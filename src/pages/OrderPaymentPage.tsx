import { useCallback, useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import ToProductButton from "../components/common/ToProductButton";
import PickupInvitation from "../components/order/PickupInvitation";
import WaitingDots from "../components/order/WaitingDots";
import { apiErrorText, errorStatus } from "../api/errors";
import { useOnlinePayment } from "../api/hooks";
import { paymentApi } from "../api/services";
import type { OnlinePayment, OnlinePaymentState } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { bankPage, canPay, PAYMENT_STATES, waitingText } from "../order/payment";
import { ROUTES } from "../routes";
import { colors } from "../theme/theme";

const TITLES: Record<OnlinePaymentState, string> = {
  UNPAID: "Замовлення очікує оплати",
  PROCESSING: "Банк обробляє оплату",
  FAILED: "Оплата не пройшла",
  PAID: "Дякуємо, замовлення оплачено",
  REFUNDED: "Кошти за замовлення повернено",
  CANCELLED: "Замовлення скасовано",
};

function details(payment: OnlinePayment): string {
  switch (payment.state) {
    case "UNPAID":
      return "Замовлення вже оформлене. Якщо ви щойно оплатили, статус оновиться сам за кілька секунд.";
    case "PROCESSING":
      return "Зазвичай це триває до хвилини. Не оплачуйте ще раз, сторінка оновиться сама.";
    case "FAILED":
      return payment.failureReason
        ? `Причина: ${payment.failureReason}. Замовлення збережене, спробуйте ще раз або іншою карткою.`
        : "Замовлення збережене, спробуйте ще раз або іншою карткою.";
    case "PAID":
      return "Ми вже отримали ваше замовлення і скоро почнемо його збирати.";
    case "REFUNDED":
      return "Гроші надійдуть на вашу картку. Строк залежить від банку, який її випустив.";
    case "CANCELLED":
      return "Його більше не можна оплатити. Якщо це помилка, зв’яжіться з нами.";
  }
}

/**
 * Sends the customer to the bank and meets them on the way back, whatever
 * happened there. The bank also returns the customers of our app here
 * (`?from=app`), and they continue in the app.
 */
export default function OrderPaymentPage() {
  const { id = "" } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const fromApp = params.get("from") === "app";
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isLoggedIn } = useAuth();
  const { data: payment, error, refetch, fetchStatus } = useOnlinePayment(id);
  // Reading fetchStatus renders the page after every check, so the last one stops the animation.
  const checks = queryClient.getQueryState(["payment", id]);
  const waiting = waitingText(
    payment?.state,
    (checks?.dataUpdateCount ?? 0) + (checks?.errorUpdateCount ?? 0),
    fetchStatus === "paused",
  );
  const [isOpening, setIsOpening] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const pay = useCallback(async () => {
    setIsOpening(true);
    setPayError(null);
    try {
      const answer = await paymentApi.pay(id);
      queryClient.setQueryData(["payment", id], answer);
      const url = bankPage(answer);
      if (url) {
        window.location.assign(url);
        return; // keep the spinner until the bank's page opens
      }
    } catch (e) {
      setPayError(apiErrorText(e, "Не вдалося відкрити сторінку оплати. Спробуйте ще раз."));
    }
    setIsOpening(false);
  }, [id, queryClient]);

  // Straight from the checkout: once, not when the customer comes back.
  const started = useRef(false);
  const payNow = (location.state as { payNow?: boolean } | null)?.payNow === true;
  useEffect(() => {
    if (!payNow || started.current) return;
    started.current = true;
    navigate(location.pathname + location.search, { replace: true, state: null });
    void pay();
  }, [payNow, location, navigate, pay]);

  // "Back" from the bank may show this page as it was left, with the spinner.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setIsOpening(false);
      void refetch();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [refetch]);

  const state = payment?.state;
  useEffect(() => {
    if (state) void queryClient.invalidateQueries({ queryKey: ["account"] });
  }, [state, queryClient]);

  const notFound = !payment && [400, 404, 409].includes(errorStatus(error) ?? 0);

  return (
    <Box sx={{ width: "100%", overflowX: "hidden" }}>
      <Header />
      <Box component="main">
        <Box sx={{ height: { xs: 100, sm: 140 } }} />
        <Box sx={{ px: 3, py: 8, maxWidth: 560, minHeight: 360, mx: "auto", textAlign: "center" }} aria-live="polite">
          {payment && (
            <>
              <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>Замовлення №{payment.orderNumber}</Box>
              <Box component="h1" sx={{ mt: 1, mb: 0, fontSize: 22, fontWeight: 700 }}>
                {TITLES[payment.state]}
              </Box>
              <Box sx={{ mt: 2, fontSize: 24, fontWeight: 700, color: PAYMENT_STATES[payment.state].color }}>
                {payment.sum.toFixed(2)} UAH
              </Box>
              {waiting && !isOpening && (
                <WaitingDots text={waiting} color={PAYMENT_STATES[payment.state].color} />
              )}
              <Box sx={{ mt: 2, fontSize: 14, lineHeight: 1.6, color: "rgba(0,0,0,0.6)" }}>{details(payment)}</Box>
              {payment.state === "PAID" && payment.isPickup && (
                <Box sx={{ mt: 2, fontSize: 14, fontWeight: 700, lineHeight: 1.6 }}>
                  <PickupInvitation />
                </Box>
              )}
            </>
          )}
          {!payment && error && (
            <>
              <Box component="h1" sx={{ m: 0, fontSize: 20, fontWeight: 700 }}>
                {notFound ? "Оплату не знайдено" : "Не вдалося завантажити стан оплати"}
              </Box>
              <Box sx={{ mt: 2, fontSize: 14, color: "rgba(0,0,0,0.6)" }}>
                {apiErrorText(error, "Перевірте з’єднання з інтернетом і спробуйте ще раз.")}
              </Box>
              {!notFound && (
                <Box sx={{ mt: 4, display: "flex", justifyContent: "center" }}>
                  <ToProductButton text="ОНОВИТИ" onClick={() => void refetch()} />
                </Box>
              )}
            </>
          )}
          {!payment && !error && <CircularProgress size={28} sx={{ color: colors.mainTextColor }} />}

          {payError && (
            <Box role="alert" sx={{ mt: 3, color: "#e53935", fontSize: 13 }}>
              {payError}
            </Box>
          )}

          {fromApp ? (
            <Box sx={{ mt: 4, fontSize: 15, fontWeight: 700 }}>
              {canPay(state)
                ? "Поверніться в додаток Little America, щоб спробувати ще раз."
                : "Тепер можна повернутися в додаток Little America."}
            </Box>
          ) : (
            <Box sx={{ mt: 5, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              {isOpening ? (
                <CircularProgress size={28} sx={{ color: colors.mainTextColor }} />
              ) : (
                canPay(state) && (
                  <>
                    <ToProductButton
                      text={state === "FAILED" ? "СПРОБУВАТИ ЩЕ РАЗ" : "СПЛАТИТИ ОНЛАЙН"}
                      onClick={() => void pay()}
                    />
                    <Box sx={{ fontSize: 12, color: colors.additionalTextColor }}>Карткою будь-якого банку, Google Pay або Apple Pay</Box>
                  </>
                )
              )}
              {isLoggedIn && payment ? (
                <TextLink text="МОЇ ЗАМОВЛЕННЯ" onClick={() => navigate(ROUTES.accountOrders)} />
              ) : (
                <TextLink text="НА ГОЛОВНУ" onClick={() => navigate(ROUTES.home)} />
              )}
            </Box>
          )}
        </Box>
      </Box>
      <Footer />
    </Box>
  );
}

function TextLink({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{ background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700 }}
    >
      {text}
    </Box>
  );
}
