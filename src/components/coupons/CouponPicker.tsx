import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import CloseIcon from "@mui/icons-material/Close";
import CouponTicket from "./CouponTicket";
import FlatTextField from "../common/FlatTextField";
import ToProductButton from "../common/ToProductButton";
import { apiErrorText, errorStatus } from "../../api/errors";
import { useMyCoupons } from "../../api/hooks";
import { couponApi } from "../../api/services";
import { useCart } from "../../cart/CartContext";
import { couponFits, discountText } from "../../coupons/coupon";
import { colors } from "../../theme/theme";

/** Coupons of the client that are not in the cart yet, and a field for the code of any other. Closes when one is added. */
export default function CouponPicker({ onClose }: { onClose: () => void }) {
  const cart = useCart();
  const { data, error: listError, isLoading, refetch } = useMyCoupons();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const field = useRef<HTMLDivElement>(null);

  const isAdded = (value: string) => cart.coupons.some((c) => c.coupon.code.toUpperCase() === value.toUpperCase());
  const coupons = data?.available.filter((c) => !isAdded(c.code)) ?? [];

  const fail = (text: string) => {
    setError(text);
    // A ticket at the top of a long list was clicked.
    field.current?.scrollIntoView({ block: "nearest" });
  };

  const apply = async (value: string) => {
    const typed = value.trim();
    if (!typed || isChecking) return;
    if (isAdded(typed)) return fail("Цей купон уже додано");
    setIsChecking(true);
    setError(null);
    try {
      const found = await couponApi.check(typed);
      if (!couponFits(found, cart.subtotal - cart.discount)) {
        fail(`Сума замовлення має бути більшою за ${discountText(found)}`);
        return;
      }
      cart.addCoupon(found);
      onClose();
    } catch (e) {
      fail(
        errorStatus(e) === 404
          ? "Такого промокоду не існує"
          : apiErrorText(e, "Не вдалося перевірити промокод. Спробуйте ще раз."),
      );
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="coupon-picker-title"
      slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pl: 3, pr: 1.5, pt: 2, pb: 1 }}>
        <Box id="coupon-picker-title" component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 700 }}>
          Додати купон
        </Box>
        <IconButton aria-label="Закрити" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>

      <Box sx={{ px: 3, py: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 1.5 }}>
        {isLoading && (
          <Skeleton variant="rounded" sx={{ width: "100%", height: "auto", aspectRatio: "2.95", borderRadius: "20px" }} />
        )}
        {listError && !data && (
          <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>
            {apiErrorText(listError, "Не вдалося завантажити купони.")}{" "}
            <Box
              component="button"
              type="button"
              onClick={() => refetch()}
              sx={{ p: 0, border: "none", background: "none", font: "inherit", color: "#dc5682", textDecoration: "underline", cursor: "pointer" }}
            >
              Спробувати ще
            </Box>
          </Box>
        )}
        {data && coupons.length === 0 && (
          <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>
            {cart.coupons.length > 0 ? "Інших купонів поки немає." : "Купонів поки немає."}
          </Box>
        )}
        {coupons.map((coupon) => (
          <Box key={coupon.id} sx={{ flexShrink: 0 }}>
            <CouponTicket coupon={coupon} label="Додати купон" onClick={() => apply(coupon.code)} />
          </Box>
        ))}
      </Box>

      <Box ref={field} sx={{ p: 3, pt: 2, flexShrink: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <FlatTextField
            placeholder="Або введіть код"
            value={code}
            onChange={(e) => {
              setError(null);
              setCode(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") apply(code);
            }}
          />
          <ToProductButton
            text="ЗАСТОСУВАТИ"
            icon={() => null}
            width={130}
            height={52}
            onClick={() => apply(code)}
            disabled={!code.trim() || isChecking}
          />
        </Box>
        {error && (
          <Box role="alert" sx={{ mt: 1, color: "#e53935", fontSize: 13 }}>
            {error}
          </Box>
        )}
      </Box>
    </Dialog>
  );
}
