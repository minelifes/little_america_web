import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import SparklesIcon from "@mui/icons-material/AutoAwesome";
import ScheduleIcon from "@mui/icons-material/Schedule";
import AboutBonuses from "../common/AboutBonuses";
import CoinsIcon from "../common/CoinsIcon";
import GiftIcon from "../common/GiftIcon";
import { BonusAmount } from "./BonusPill";
import { useBonusBalance, useBonusInfo } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import gift from "../../assets/coupons/bonus_gift.png";
import { BONUS_GRADIENT, dayText, numberText } from "../../bonuses/bonuses";

const plainButton = {
  border: "none",
  background: "none",
  color: "inherit",
  fontFamily: "inherit",
  textAlign: "left",
  cursor: "pointer",
} as const;

/** "10 coins діють до 31.12.2026" for what expires next. */
function useExpiring() {
  const next = useBonusBalance().data?.expiring[0];
  return (
    next && (
      <span>
        <BonusAmount points={next.amount} /> діють до {dayText(next.until)}
      </span>
    )
  );
}

/** How many bonuses the client has and what expires next, the same as in the app. */
export default function BonusBalanceCard() {
  const info = useBonusInfo();
  const { data: wallet, error, refetch } = useBonusBalance();
  const expiring = useExpiring();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Box
      sx={{
        overflow: "hidden",
        borderRadius: "22px",
        background: BONUS_GRADIENT,
        color: "#ffffff",
        fontSize: 13,
        lineHeight: 1.35,
      }}
    >
      <Box sx={{ p: "18px 20px 14px", background: `url(${gift}) right 6px center / auto 86% no-repeat` }}>
        <Box sx={{ fontSize: 15, fontWeight: 600 }}>Ваш баланс</Box>
        <Box sx={{ mt: "4px", fontSize: 48, lineHeight: 1.2, fontWeight: 700 }}>
          {wallet ? (
            <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {numberText(wallet.balance)}
              <Box component="span" sx={{ display: "flex", fontSize: 38 }}>
                <CoinsIcon />
                <SparklesIcon sx={{ fontSize: 18, ml: "4px" }} />
              </Box>
            </Box>
          ) : (
            !error && <Skeleton width={120} sx={{ bgcolor: "rgba(255,255,255,0.3)" }} />
          )}
        </Box>
        {error && !wallet && (
          <Box>
            {apiErrorText(error, "Не вдалося завантажити баланс.")}{" "}
            <Box
              component="button"
              type="button"
              onClick={() => refetch()}
              sx={{ ...plainButton, p: 0, fontSize: 13, fontWeight: 700, textDecoration: "underline" }}
            >
              Спробувати ще
            </Box>
          </Box>
        )}
        {expiring && (
          <Box sx={{ mt: "6px", display: "flex", alignItems: "center", gap: "6px" }}>
            <ScheduleIcon sx={{ fontSize: 16 }} />
            {expiring}
          </Box>
        )}
      </Box>
      {info && (
        <Box sx={{ mx: "20px", borderTop: "1px solid rgba(255,255,255,0.25)" }}>
          <Box
            component="button"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setIsOpen(true)}
            sx={{
              ...plainButton,
              width: "100%",
              p: "13px 0 15px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              fontSize: 13,
              "&:focus-visible": { outline: "2px solid #ffffff", outlineOffset: "-4px", borderRadius: "8px" },
            }}
          >
            <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <GiftIcon />
              <span>
                <BonusAmount points={info.coins} /> за кожні {info.spentSum} ₴
              </span>
            </Box>
            <InfoIcon sx={{ fontSize: 20 }} />
          </Box>
        </Box>
      )}
      {isOpen && info && <AboutBonuses info={info} onClose={() => setIsOpen(false)} />}
    </Box>
  );
}

interface BonusBalanceRowProps {
  title: string;
  /** Instead of the balance, for example what is left with the cart. */
  points?: number;
  onClick?: () => void;
}

/** The same in one row, for places that are about something else. */
export function BonusBalanceRow({ title, points, onClick }: BonusBalanceRowProps) {
  const { data: wallet } = useBonusBalance();
  const expiring = useExpiring();
  const amount = points ?? wallet?.balance;

  return (
    <Box
      {...(onClick && { component: "button", type: "button", onClick })}
      sx={{
        ...(onClick && plainButton),
        width: "100%",
        minHeight: 68,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        gap: "9px",
        p: "12px 12px 12px 14px",
        borderRadius: "22px",
        background: BONUS_GRADIENT,
        color: "#ffffff",
        "&:focus-visible": { outline: "2px solid #161616", outlineOffset: "2px" },
      }}
    >
      <Box sx={{ display: "flex", fontSize: 22, pr: "11px", borderRight: "1.5px solid rgba(255,255,255,0.8)", py: "5px" }}>
        <GiftIcon />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ fontSize: 14, fontWeight: 600 }}>{title}</Box>
        {expiring && <Box sx={{ mt: "2px", fontSize: 12 }}>{expiring}</Box>}
      </Box>
      <Box component="img" src={gift} alt="" sx={{ height: { xs: 42, sm: 48 }, mx: "-8px", display: { xs: points === undefined ? "block" : "none", sm: "block" } }} />
      {amount !== undefined && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            p: onClick ? "7px 4px 7px 10px" : "7px 12px 7px 10px",
            borderRadius: "999px",
            backgroundColor: "rgba(255,255,255,0.85)",
            color: "#BC2F5A",
            fontSize: 20,
            fontWeight: 700,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
          }}
        >
          <CoinsIcon />
          {numberText(amount)}
          {onClick && <ChevronRightIcon sx={{ ml: "-4px" }} />}
        </Box>
      )}
    </Box>
  );
}
