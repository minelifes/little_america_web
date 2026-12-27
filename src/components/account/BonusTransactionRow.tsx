import Box from "@mui/material/Box";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { RECEIPT_ACCENT_PINK } from "./ReceiptView";
import { colors } from "../../theme/theme";
import { formatUkrainianDateTime } from "../../utils/date";
import type { BonusTransaction } from "../../api/types";

const TITLES: Record<BonusTransaction["type"], string> = {
  EARNED: "Нараховано",
  SPENT: "Витрачено",
  RETURNED: "Повернено",
  TAKEN_BACK: "Знято",
  EXPIRED: "Термін дії минув",
  MANUAL: "Змінено магазином",
};

/** `onClick` opens the order, if there is one. */
export default function BonusTransactionRow({ transaction, onClick }: { transaction: BonusTransaction; onClick?: () => void }) {
  const { type, amount, orderNumber, comment } = transaction;
  return (
    <Box
      component={onClick ? "button" : "div"}
      onClick={onClick}
      sx={{
        width: "100%",
        textAlign: "left",
        display: "flex",
        alignItems: "center",
        gap: 2,
        backgroundColor: "rgba(0,0,0,0.02)",
        border: "none",
        borderRadius: "14px",
        cursor: onClick ? "pointer" : "default",
        color: colors.mainTextColor,
        fontFamily: "inherit",
        p: 3,
        mb: 2,
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ fontSize: 14, fontWeight: 600 }}>
          {TITLES[type] ?? TITLES.MANUAL}
          {orderNumber ? `, замовлення №${orderNumber}` : ""}
        </Box>
        <Box sx={{ mt: "6px", fontSize: 13, color: colors.additionalTextColor, overflowWrap: "anywhere" }}>
          {formatUkrainianDateTime(transaction.createdAt)}
          {comment ? ` · ${comment}` : ""}
        </Box>
      </Box>
      <Box component="span" sx={{ fontSize: 15, fontWeight: 700, whiteSpace: "nowrap", color: amount > 0 ? RECEIPT_ACCENT_PINK : undefined }}>
        {amount > 0 ? "+" : "−"}
        {Math.abs(amount)} Б
      </Box>
      {onClick && <ChevronRightIcon sx={{ fontSize: 20, color: "rgba(0,0,0,0.3)", flexShrink: 0 }} />}
    </Box>
  );
}
