import { useState } from "react";
import Box from "@mui/material/Box";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import AboutBonuses from "./AboutBonuses";
import CoinsIcon from "./CoinsIcon";
import { useBonusInfo } from "../../api/hooks";
import { BONUS_GRADIENT, bonusesFor, bonusWord, numberText } from "../../bonuses/bonuses";
import { colors } from "../../theme/theme";

interface EarnedBonusesProps {
  productId: number;
  /** UAH, with the discount. */
  price: number;
  /** With the explanation, for the page of a product. */
  isFull?: boolean;
}

const badge = {
  display: "inline-flex",
  alignItems: "center",
  flexShrink: 0,
  gap: "4px",
  p: "4px 9px",
  border: "none",
  borderRadius: "999px",
  background: BONUS_GRADIENT,
  color: "#ffffff",
  fontFamily: "inherit",
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
} as const;

/** Coins and "+5", for a product or the whole cart. */
export function EarnedBadge({ amount }: { amount: number }) {
  return (
    <Box component="span" role="img" aria-label={`Ви отримаєте ${amount} ${bonusWord(amount)}`} sx={badge}>
      <CoinsIcon />
      <span>+{numberText(amount)}</span>
    </Box>
  );
}

/** Coins and "+5" for a product, the same as in the app. Nothing when it gives none. */
export default function EarnedBonuses({ productId, price, isFull = false }: EarnedBonusesProps) {
  const info = useBonusInfo();
  const [isOpen, setIsOpen] = useState(false);
  const amount = bonusesFor(info, productId, price);
  if (!info || amount === 0) return null;
  if (!isFull) return <EarnedBadge amount={amount} />;

  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Ви отримаєте ${amount} ${bonusWord(amount)}`}
        sx={{
          ...badge,
          // Small, so that the price stands out, but easy to tap.
          position: "relative",
          "&::after": { content: '""', position: "absolute", inset: "-9px 0" },
          p: "5px 10px",
          cursor: "pointer",
          "&:focus-visible": { outline: `2px solid ${colors.mainColor}`, outlineOffset: "2px" },
        }}
      >
        <CoinsIcon />
        <span>+{numberText(amount)}</span>
        <InfoIcon sx={{ fontSize: 16, ml: "2px" }} />
      </Box>
      {isOpen && <AboutBonuses info={info} onClose={() => setIsOpen(false)} />}
    </>
  );
}
