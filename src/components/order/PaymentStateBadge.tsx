import Box from "@mui/material/Box";
import { PAYMENT_STATES } from "../../order/payment";
import type { OnlinePaymentState } from "../../api/types";

export default function PaymentStateBadge({ state }: { state: OnlinePaymentState }) {
  const { label, bg, color } = PAYMENT_STATES[state];
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: "999px",
        backgroundColor: bg,
        color,
        fontSize: 12,
        fontWeight: 700,
        px: "12px",
        py: "6px",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </Box>
  );
}
