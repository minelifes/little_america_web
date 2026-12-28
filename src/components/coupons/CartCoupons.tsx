import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import CouponPicker from "./CouponPicker";
import { useAuth } from "../../auth/AuthContext";
import { useCart } from "../../cart/CartContext";
import { discountText, moneyText } from "../../coupons/coupon";
import { colors } from "../../theme/theme";

const PINK = "#dc5682";

/** The coupons of the cart: pick or enter, see what each takes off, remove. */
export default function CartCoupons() {
  const cart = useCart();
  const auth = useAuth();
  const [picking, setPicking] = useState(false);

  // Nothing to take a discount from.
  if (cart.subtotal <= 0) return null;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {cart.coupons.map(({ coupon, discount }) => (
        <Box
          key={coupon.code}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            minHeight: 48,
            pl: 2,
            pr: "6px",
            borderRadius: "12px",
            backgroundColor: "#fdeff3",
            fontSize: 14,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            <b>{coupon.code}</b>
            {coupon.discountType === "PERCENT" && ` · ${discountText(coupon)}`}
          </Box>
          <Box component="span" sx={{ whiteSpace: "nowrap" }}>
            −{moneyText(discount)} UAH
          </Box>
          <IconButton aria-label={`Прибрати купон ${coupon.code}`} onClick={() => cart.removeCoupon(coupon.code)}>
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>
      ))}

      <Box
        component="button"
        type="button"
        onClick={() => (auth.isLoggedIn ? setPicking(true) : auth.open("loginPhone", "Купони діють лише для зареєстрованих клієнтів. Увійдіть, щоб додати купон."))}
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          width: "100%",
          minHeight: 48,
          px: 2,
          border: "1px dashed rgba(220,86,130,0.5)",
          borderRadius: "12px",
          background: "none",
          color: colors.mainTextColor,
          fontFamily: "inherit",
          fontSize: 14,
          fontWeight: 700,
          textAlign: "left",
          cursor: "pointer",
          transition: "background-color 200ms ease",
          "&:hover": { backgroundColor: "#fdeff3" },
        }}
      >
        {cart.coupons.length > 0 ? (
          <AddIcon sx={{ fontSize: 20, color: PINK }} />
        ) : (
          <LocalOfferOutlinedIcon sx={{ fontSize: 20, color: PINK }} />
        )}
        {cart.coupons.length > 0 ? "Додати купон" : "Є купон на знижку?"}
      </Box>

      {picking && auth.isLoggedIn && <CouponPicker onClose={() => setPicking(false)} />}
    </Box>
  );
}
