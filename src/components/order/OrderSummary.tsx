import Box from "@mui/material/Box";
import { BonusAmount } from "../account/BonusPill";
import NetworkImage from "../common/NetworkImage";
import { colors } from "../../theme/theme";
import { cartItemKey } from "../../cart/CartContext";
import { discountText, moneyText, type CountedCoupon } from "../../coupons/coupon";
import type { CartItem } from "../../api/types";

interface OrderSummaryProps {
  items: CartItem[];
  subtotal: number;
  /** Only shown when >0 — see order/deliveryFee.ts for why this is a UI-only placeholder. */
  deliveryFee?: number;
  coupons?: CountedCoupon[];
  /** Paid online now, so the delivery is paid to the carrier later. */
  paidOnline?: boolean;
}

// Ported from OrderCartList (order_cart_list.dart) — the order-summary card
// shown alongside the checkout wizard's steps 1-2.
export default function OrderSummary({ items, subtotal, deliveryFee = 0, coupons = [], paidOnline = false }: OrderSummaryProps) {
  const bonuses = items.reduce((sum, i) => sum + (i.bonusPrice ?? 0) * i.count, 0);
  const total = coupons.reduce((sum, c) => sum + c.discount, 0);
  return (
    <Box sx={{ borderRadius: "16px", backgroundColor: "rgba(0,0,0,0.03)", p: 3 }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {[...items].sort((a, b) => (a.bonusPrice === undefined ? 0 : 1) - (b.bonusPrice === undefined ? 0 : 1)).map((item) => (
          <Box key={cartItemKey(item)} sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box sx={{ width: 64, height: 64, flexShrink: 0 }}>
              <NetworkImage src={item.productImage} alt={item.productTitle} radius={8} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box
                sx={{
                  fontSize: 14,
                  overflow: "hidden",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                }}
              >
                {item.productTitle}
              </Box>
              <Box sx={{ mt: "2px", fontSize: 12, color: colors.additionalTextColor }}>
                {item.smell ? `${item.smell.title} · ` : ""}x {item.count}
              </Box>
            </Box>
            <Box component="span" sx={{ fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
              {item.bonusPrice === undefined ? `${item.sum.toFixed(0)} UAH` : <BonusAmount points={item.bonusPrice * item.count} />}
            </Box>
          </Box>
        ))}
      </Box>

      <Box sx={{ height: 1, backgroundColor: "rgba(0,0,0,0.08)", my: 3 }} />

      {coupons.map(({ coupon, discount }) => (
        <Box key={coupon.code} sx={{ display: "flex", justifyContent: "space-between", gap: 2, mb: 1 }}>
          <Box component="span" sx={{ fontSize: 14, color: colors.additionalTextColor }}>
            Купон {coupon.code} ({discountText(coupon)}):
          </Box>
          <Box component="span" sx={{ fontSize: 14, whiteSpace: "nowrap" }}>
            −{moneyText(discount)} UAH
          </Box>
        </Box>
      ))}

      {bonuses > 0 && (
        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
          <Box component="span" sx={{ fontSize: 14, color: colors.additionalTextColor }}>
            Бонусами:
          </Box>
          <Box component="span" sx={{ fontSize: 14 }}>
            <BonusAmount points={bonuses} />
          </Box>
        </Box>
      )}

      {deliveryFee > 0 && (
        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
          <Box component="span" sx={{ fontSize: 14, color: colors.additionalTextColor }}>
            {paidOnline ? "Доставка (оплачується окремо):" : "Доставка:"}
          </Box>
          <Box component="span" sx={{ fontSize: 14 }}>
            {paidOnline && "від "}{deliveryFee.toFixed(0)} UAH
          </Box>
        </Box>
      )}

      <Box sx={{ display: "flex", justifyContent: "space-between" }}>
        <Box component="span" sx={{ fontSize: 15, fontWeight: 700 }}>
          {paidOnline && subtotal > 0 ? "До сплати онлайн:" : "Всього:"}
        </Box>
        <Box component="span" sx={{ fontSize: 16, fontWeight: 700 }}>
          {moneyText(subtotal - total + (paidOnline ? 0 : deliveryFee))} UAH
        </Box>
      </Box>
    </Box>
  );
}
