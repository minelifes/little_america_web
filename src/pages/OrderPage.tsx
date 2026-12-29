import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import { Navigate } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import GradientLine from "../components/common/GradientLine";
import CartStep from "../components/order/CartStep";
import OrderUserDataStep, {
  emptyPersonalData,
} from "../components/order/OrderUserDataStep";
import type { PersonalData } from "../components/order/OrderUserDataStep";
import OrderDeliveryStep, {
  emptyDeliveryData,
} from "../components/order/OrderDeliveryStep";
import type { DeliveryData } from "../components/order/OrderDeliveryStep";
import OrderSummary from "../components/order/OrderSummary";
import OrderConfirmation from "../components/order/OrderConfirmation";
import { useAuth } from "../auth/AuthContext";
import { useCart } from "../cart/CartContext";
import { orderApi } from "../api/services";
import { apiErrorText, errorStatus } from "../api/errors";
import { estimateDeliveryFee } from "../order/deliveryFee";
import { CASH_ON_DELIVERY_NOTE, DELIVERY_METHODS, isCashOnDelivery, paymentFor, SELF_PICKUP_ID, UKR_POST_ID } from "../order/deliveryMethods";
import { parsePhoneDigits, toE164 } from "../order/phone";
import { addressChoice } from "../order/addresses";
import { useAddresses, useProfile } from "../api/hooks";
import { ROUTES } from "../routes";
import { checkoutDraft, keepCheckoutDraft } from "../order/draft";
import { stockFromError } from "../order/stock";
import { scrollToTop } from "../utils/scroll";
import type { OrderRequest } from "../api/types";

const STEPS = ["КОШИК", "ОФОРМЛЕННЯ ДАННИХ", "ДОСТАВКА ТА ОПЛАТА"];

// Ported from lib/resources/pages/order_page/order_page.dart — the 2-step
// wizard (OrderUserData / OrderAddress) and its exact validation, plus a
// step 0 ("КОШИК") that doesn't exist in the Dart source at all (Flutter
// only has the CartDrawer, whose checkout button navigates straight here —
// see CartStep.tsx for why this step was added fresh). The
// invented delivery fee on step 2 is also new — see order/deliveryFee.ts.
export default function OrderPage() {
  const cart = useCart();
  const { isLoggedIn } = useAuth();
  const [step, setStep] = useState(0);
  const [personal, setPersonal] = useState<PersonalData>(() => checkoutDraft()?.personal ?? emptyPersonalData);
  const [delivery, setDelivery] = useState<DeliveryData>(() => checkoutDraft()?.delivery ?? emptyDeliveryData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [payOrderId, setPayOrderId] = useState<string | null>(null);
  const [confirmationImages, setConfirmationImages] = useState<string[]>([]);
  const [note, setNote] = useState<string>();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const deliveryFee = estimateDeliveryFee(delivery.methodId);
  const payment = paymentFor(delivery.methodId, delivery.paymentMethod);
  // Taken for bonuses or covered by certificates.
  const nothingToPay = cart.toPay <= 0;
  const cashOnDelivery = !nothingToPay && isCashOnDelivery(delivery.methodId, payment);

  const queryClient = useQueryClient();
  const { data: profile } = useProfile();
  const { data: loadedAddresses } = useAddresses();
  const addresses = isLoggedIn ? loadedAddresses : undefined;
  const mainAddress = addresses?.[0];
  const pickedAddress = addresses?.find((a) => a.id === delivery.addressId);

  // Only what the client hasn't typed yet.
  useEffect(() => {
    if (!isLoggedIn || !profile) return;
    setPersonal((p) => ({
      ...p,
      name: p.name || profile.name || "",
      lastname: p.lastname || profile.lastname || "",
      phone: p.phone || parsePhoneDigits(profile.phone ?? ""),
      email: p.email || profile.email || "",
    }));
  }, [isLoggedIn, profile]);

  useEffect(() => {
    setDelivery((d) => {
      // Signed out: somebody else's address must not stay.
      if (!isLoggedIn) return d.addressId ? { ...d, addressId: null, methodId: null } : d;
      if (!mainAddress || d.methodId !== null || d.addressId) return d;
      return { ...d, addressId: mainAddress.id, methodId: mainAddress.deliveryService };
    });
  }, [isLoggedIn, mainAddress]);

  // Without the last product the cart is empty and this page closes, but what was typed is still needed.
  useEffect(() => {
    keepCheckoutDraft(orderNumber ? null : { personal, delivery });
  }, [personal, delivery, orderNumber]);

  if (payOrderId) {
    return <Navigate to={`${ROUTES.orderPayment}${payOrderId}`} replace state={{ payNow: true }} />;
  }

  // Ported from OrderPage.initState()'s empty-cart guard — but only before
  // an order has actually been placed, since createOrder() clears the cart
  // right before flipping to the confirmation screen (so the confirmation
  // screen would otherwise immediately bounce itself back to home).
  if (cart.items.length === 0 && !orderNumber) {
    return <Navigate to={ROUTES.home} replace />;
  }

  const goToStep = (s: number) => {
    setStep(s);
    scrollToTop(true);
  };

  const handleSubmit = async () => {
    if (delivery.methodId === null) return;
    const place = pickedAddress ?? delivery;
    // A saved address can be for another person.
    const recipient = pickedAddress?.phone
      ? { name: pickedAddress.name ?? "", lastname: pickedAddress.lastname ?? "", phone: pickedAddress.phone }
      : { name: personal.name, lastname: personal.lastname, phone: toE164(personal.phone) };
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const method = DELIVERY_METHODS.find((m) => m.id === delivery.methodId)!;
      const request: OrderRequest = {
        orderDetails: cart.items.map((i) => ({
          product: i.productId,
          count: i.count,
          smellId: i.smell?.id,
          smellTitle: i.smell?.title,
          isPresent: false,
          bonusPrice: i.bonusPrice,
          // Coupons are for the whole order (`couponCodes` below), so this is
          // always 0, not the product's own sale discount (already baked
          // into `sum`/the item's displayed price).
          promoDiscount: 0,
        })),
        client: {
          ...recipient,
          middlename: "",
          email: personal.email || undefined,
          npCity: place.npCity ?? undefined,
          npWarehouse: place.npWarehouse ?? undefined,
          ukrpostCity:
            delivery.methodId === UKR_POST_ID
              ? place.ukrpostCity
              : undefined,
          ukrpostArea:
            delivery.methodId === UKR_POST_ID
              ? place.ukrpostArea
              : undefined,
          ukrpostDistrict:
            delivery.methodId === UKR_POST_ID
              ? place.ukrpostDistrict
              : undefined,
          ukrpostIndex:
            delivery.methodId === UKR_POST_ID
              ? place.ukrpostIndex
              : undefined,
          sex: 0,
          birthday: 0,
        },
        globalDiscount: 0,
        deliveryMethod: method,
        desires: "",
        couponCodes: cart.coupons.map((c) => c.coupon.code),
        certificates: cart.certificates.map((c) => c.number),
        paymentMethod: payment,
        contactRequested: delivery.contactRequested,
        ...(isLoggedIn ? addressChoice(delivery, addresses) : {}),
        sum: cart.subtotal - cart.discount,
        wishes: cart.items.flatMap((i) => i.wishes ?? []),
      };
      const saved = await orderApi.save(request);
      queryClient.invalidateQueries({ queryKey: ["account"] });
      queryClient.invalidateQueries({ queryKey: ["bonuses", "products"] });
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
      setConfirmationImages(cart.items.map((i) => i.productImage));
      if (cashOnDelivery) {
        setNote(CASH_ON_DELIVERY_NOTE);
      } else if (delivery.contactRequested) {
        setNote("Ми зв’яжемося з вами, щоб відповісти на ваші питання.");
      }
      cart.clear();
      if (payment === "ONLINE" && saved.id && saved.toPay > 0) setPayOrderId(saved.id);
      setOrderNumber(String(saved.number));
    } catch (e) {
      const stock = stockFromError(e);
      if (stock) {
        // Sold in the store or to somebody else meanwhile: the cart shows what is gone.
        cart.setStock(stock);
        queryClient.invalidateQueries({ queryKey: ["products"] });
        queryClient.invalidateQueries({ queryKey: ["product"] });
        queryClient.invalidateQueries({ queryKey: ["bonuses", "products"] });
        goToStep(0);
        return;
      }
      setSubmitError(apiErrorText(e, "Не вдалося оформити замовлення. Спробуйте ще раз."));
      // Not enough bonuses, or somebody took the last product: the client has to change the cart.
      if (errorStatus(e) === 409 && cart.items.some((i) => i.bonusPrice !== undefined)) {
        queryClient.invalidateQueries({ queryKey: ["account", "wallet"] });
        queryClient.invalidateQueries({ queryKey: ["bonuses"] });
        goToStep(0);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box sx={{ width: "100%", overflowX: "hidden" }}>
      <Header />
      <Box component="main">
        <Box sx={{ height: { xs: 100, sm: 140 } }} />

        {orderNumber ? (
          <OrderConfirmation
            orderNumber={orderNumber}
            decorativeImages={confirmationImages}
            isPickup={delivery.methodId === SELF_PICKUP_ID}
            note={note}
          />
        ) : (
          <Box sx={{ px: { xs: 2, md: 4 }, maxWidth: 1200, mx: "auto" }}>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 1,
              }}
            >
              {STEPS.map((label, i) => (
                <Box key={label} sx={{ display: "flex", alignItems: "center" }}>
                  {i > 0 && (
                    <Box
                      component="span"
                      sx={{ mx: 1, color: "rgba(0,0,0,0.2)", fontSize: 13 }}
                    >
                      ›
                    </Box>
                  )}
                  <Box
                    component={i < step ? "button" : "span"}
                    onClick={i < step ? () => goToStep(i) : undefined}
                    sx={{
                      background: "none",
                      border: "none",
                      cursor: i < step ? "pointer" : "default",
                      p: 0,
                      fontFamily: "inherit",
                      fontSize: 13,
                      fontWeight: i === step ? 700 : 400,
                      letterSpacing: "0.5px",
                      color: i === step ? "#161616" : "rgba(0,0,0,0.4)",
                    }}
                  >
                    {label}
                  </Box>
                </Box>
              ))}
            </Box>

            <GradientLine padding="16px 0 36px 0" />

            {step === 0 && (
              <CartStep
                error={submitError}
                onNext={() => {
                  setSubmitError(null);
                  goToStep(1);
                }}
              />
            )}

            {step > 0 && (
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                <Box sx={{ flex: "2 1 480px" }}>
                  {step === 1 && (
                    <OrderUserDataStep
                      value={personal}
                      onChange={setPersonal}
                      onNext={() => goToStep(2)}
                    />
                  )}
                  {step === 2 && (
                    <>
                      <OrderDeliveryStep
                        value={delivery}
                        onChange={setDelivery}
                        isLoggedIn={isLoggedIn}
                        savedAddresses={addresses}
                        onBack={() => goToStep(1)}
                        onSubmit={handleSubmit}
                        isSubmitting={isSubmitting}
                        nothingToPay={nothingToPay}
                      />
                      {submitError && (
                        <Box sx={{ mt: 2, color: "#e53935", fontSize: 13 }}>
                          {submitError}
                        </Box>
                      )}
                    </>
                  )}
                </Box>
                <Box sx={{ flex: "1 1 320px" }}>
                  <OrderSummary
                    items={cart.items}
                    subtotal={cart.subtotal}
                    coupons={cart.coupons}
                    certificates={cart.certificates}
                    deliveryFee={step === 2 ? deliveryFee : 0}
                    paidOnline={step === 2 && (nothingToPay || payment === "ONLINE")}
                  />
                </Box>
              </Box>
            )}

            <Box sx={{ height: 60 }} />
          </Box>
        )}
      </Box>

      <Footer />
    </Box>
  );
}
