import Box from "@mui/material/Box";
import { BonusAmount } from "../account/BonusPill";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import { useNavigate } from "react-router-dom";
import { EarnedBadge } from "../common/EarnedBonuses";
import NetworkImage from "../common/NetworkImage";
import NumericStepper from "../common/NumericStepper";
import CloseIcon from "../common/CloseIcon";
import ToProductButton from "../common/ToProductButton";
import BonusDivider from "../cart/BonusDivider";
import CartCertificates from "../certificates/CartCertificates";
import CartCoupons from "../coupons/CartCoupons";
import { moneyText } from "../../coupons/coupon";
import useBonusCart from "../../bonuses/useBonusCart";
import { cartItemKey, useCart } from "../../cart/CartContext";
import { colors } from "../../theme/theme";
import { iconHoverSx } from "../../theme/interactions";
import { ROUTES } from "../../routes";
import type { CartItem } from "../../api/types";

// NOT ported from Dart — the Flutter source has no standalone cart page,
// only the CartDrawer (see cart_widget.dart/cart_list.dart), whose checkout
// button navigates straight to /order. This is step 0 of the order flow,
// built fresh to match the "МІЙ КОШИК" screenshot, reusing the same
// CartContext data the drawer uses.
/** `error` is why the server did not take the order. */
export default function CartStep({ onNext, error }: { onNext: () => void; error?: string | null }) {
  const cart = useCart();
  const navigate = useNavigate();

  const bonuses = useBonusCart();

  const line = (item: CartItem) => (
    <Box
      key={cartItemKey(item)}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 3,
        p: 2,
        borderRadius: "16px",
        backgroundColor: "rgba(0,0,0,0.03)",
        // Always there, so that the card keeps its size.
        border: `1px solid ${bonuses.problemOf(item) ? "#e53935" : "transparent"}`,
        flexWrap: "wrap",
      }}
    >
      <Box sx={{ width: 100, height: 100, flexShrink: 0 }}>
        <NetworkImage src={item.productImage} alt={item.productTitle} radius={8} />
      </Box>

      <Box sx={{ flex: "1 1 200px", minWidth: 160 }}>
        <Box sx={{ fontSize: 15, fontWeight: 700 }}>{item.productTitle}</Box>
        {item.smell && (
          <Box sx={{ mt: "2px", fontSize: 13, color: colors.additionalTextColor }}>{item.smell.title}</Box>
        )}
        <Box sx={{ mt: "4px", fontSize: 13, color: colors.additionalTextColor }}>x {item.count}</Box>
        {bonuses.problemOf(item) && (
          <Box sx={{ mt: "4px", fontSize: 13, color: "#e53935" }}>{bonuses.problemOf(item)}</Box>
        )}
      </Box>

      <NumericStepper
        value={item.count}
        onChange={(count) => cart.changeCount(item, count)}
        minValue={1}
        maxValue={bonuses.maxCount(item)}
      />

      <Box sx={{ fontSize: 16, fontWeight: 700, minWidth: 90, textAlign: "right" }}>
        {item.bonusPrice === undefined ? `${item.sum.toFixed(0)} UAH` : <BonusAmount points={item.bonusPrice * item.count} />}
      </Box>

      <Box
        component="button"
        onClick={() => cart.removeItem(item)}
        aria-label="Видалити товар"
        sx={{
          background: "none",
          border: "none",
          cursor: "pointer",
          width: 36,
          height: 36,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          ...iconHoverSx,
        }}
      >
        <CloseIcon size={16} color={colors.additionalTextColor} />
      </Box>
    </Box>
  );

  return (
    <Box>
      <Box component="h1" sx={{ m: 0, mb: 4, fontSize: 20, fontWeight: 700, textAlign: "center" }}>
        МІЙ КОШИК
      </Box>

      {bonuses.outOfStock && (
        <Box
          role="alert"
          sx={{ mb: 3, p: 2, borderRadius: "16px", border: "1px solid #e53935", color: "#e53935", fontSize: 14, textAlign: "center" }}
        >
          Поки ви оформлювали замовлення, частину товарів розкупили. Приберіть їх або зменште кількість.
          Ваші дані збережено, вводити їх ще раз не потрібно.
        </Box>
      )}

      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {cart.items.filter((i) => i.bonusPrice === undefined).map(line)}
        {bonuses.items.length > 0 && <BonusDivider left={bonuses.left} />}
        {bonuses.items.map(line)}
      </Box>

      <Box sx={{ mt: 4, ml: "auto", maxWidth: 380, display: "flex", flexDirection: "column", gap: 1 }}>
        <CartCoupons />
        <CartCertificates />
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 1.5, mt: 3 }}>
        {bonuses.earned > 0 && <EarnedBadge amount={bonuses.earned} />}
        <Box component="span" sx={{ fontSize: 18, fontWeight: 700 }}>
          {cart.certificates.length > 0 ? "До сплати" : "Всього"}: {moneyText(cart.toPay)} UAH{bonuses.spent > 0 && (
            <>
              {" + "}
              <BonusAmount points={bonuses.spent} />
            </>
          )}
        </Box>
      </Box>
      {(error ?? bonuses.problem) && (
        <Box role="alert" sx={{ mt: 2, textAlign: "right", fontSize: 13, color: "#e53935" }}>
          {error ?? bonuses.problem}
        </Box>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2, mt: 5 }}>
        <Box
          component="button"
          onClick={() => navigate(ROUTES.products)}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontFamily: "inherit",
            fontSize: 13,
            fontWeight: 700,
            color: colors.mainTextColor,
          }}
        >
          <ChevronLeftIcon sx={{ fontSize: 18 }} />
          ПОВЕРНУТИСЬ ДО ПОКУПОК
        </Box>

        <ToProductButton
          text="ОФОРМИТИ ЗАМОВЛЕННЯ"
          width={260}
          onClick={onNext}
          disabled={cart.items.length === 0 || !!bonuses.problem}
        />
      </Box>
    </Box>
  );
}
