import Box from "@mui/material/Box";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import BagIcon from "@mui/icons-material/LocalMallOutlined";
import ScheduleIcon from "@mui/icons-material/Schedule";
import StoreIcon from "@mui/icons-material/StorefrontOutlined";
import { RECEIPT_ACCENT_PINK } from "./ReceiptView";
import { colors } from "../../theme/theme";
import { numberText } from "../../bonuses/bonuses";
import { formatUkrainianDateTime } from "../../utils/date";
import type { BonusTransaction } from "../../api/types";

const SOFT_PINK = "#fdeaf0";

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
  const Icon = type === "EXPIRED" ? ScheduleIcon : orderNumber ? BagIcon : StoreIcon;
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
        background: "none",
        border: "none",
        cursor: onClick ? "pointer" : "default",
        color: colors.mainTextColor,
        fontFamily: "inherit",
        p: "14px 0",
      }}
    >
      <Box
        sx={{
          width: 44,
          height: 44,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          backgroundColor: SOFT_PINK,
          color: RECEIPT_ACCENT_PINK,
        }}
      >
        <Icon sx={{ fontSize: 22 }} />
      </Box>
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
      <Box
        component="span"
        sx={{
          px: "14px",
          py: "7px",
          borderRadius: "999px",
          backgroundColor: amount > 0 ? SOFT_PINK : "rgba(0,0,0,0.05)",
          color: amount > 0 ? RECEIPT_ACCENT_PINK : undefined,
          fontSize: 16,
          fontWeight: 700,
          whiteSpace: "nowrap",
        }}
      >
        {amount > 0 ? "+" : "−"}
        {numberText(Math.abs(amount))}
      </Box>
      {onClick && <ChevronRightIcon sx={{ fontSize: 20, color: "rgba(0,0,0,0.3)", flexShrink: 0 }} />}
    </Box>
  );
}
