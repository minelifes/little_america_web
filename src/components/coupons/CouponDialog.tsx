import { useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import Barcode from "./Barcode";
import { CouponValue } from "./CouponTicket";
import ToProductButton from "../common/ToProductButton";
import { formatDay } from "../../coupons/coupon";
import { colors } from "../../theme/theme";
import type { Coupon } from "../../api/types";

/** The barcode large enough for the scanner at the cash desk. */
export default function CouponDialog({ coupon, onClose }: { coupon: Coupon; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
    } catch {
      // Not allowed by the browser, the code is on the screen anyway.
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-label={`Купон ${coupon.code}`}
      slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
    >
      <IconButton aria-label="Закрити" onClick={onClose} sx={{ position: "absolute", right: 10, top: 10 }}>
        <CloseIcon />
      </IconButton>
      <Box sx={{ p: 3, pt: 5, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <CouponValue discount={coupon} size="44px" />
        <Box sx={{ mt: "4px", fontSize: 14 }}>{coupon.description}</Box>
        <Box sx={{ mt: "4px", fontSize: 13, color: colors.additionalTextColor }}>
          Дійсний до {formatDay(coupon.expiresAt)}
          <br />
          {coupon.reusable ? "Можна використовувати багато разів" : "Можна використати один раз"}
        </Box>
        <Box sx={{ width: "100%", my: 3, p: 3, border: "1px solid rgba(0,0,0,0.08)", borderRadius: "16px" }}>
          <Barcode code={coupon.code} height={96} />
          <Box sx={{ mt: "12px", fontSize: 20, fontWeight: 700 }}>{coupon.code}</Box>
        </Box>
        <ToProductButton
          text={copied ? "КОД СКОПІЙОВАНО" : "СКОПІЮВАТИ КОД"}
          icon={() => null}
          width="100%"
          onClick={copy}
        />
      </Box>
    </Dialog>
  );
}
