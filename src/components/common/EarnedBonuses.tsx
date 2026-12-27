import { useState } from "react";
import Box from "@mui/material/Box";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import AboutBonuses from "./AboutBonuses";
import GiftIcon from "./GiftIcon";
import { BonusAmount } from "../account/BonusPill";
import { useBonusInfo } from "../../api/hooks";
import { BONUS_GRADIENT, bonusesFor, bonusWord } from "../../bonuses/bonuses";
import { colors } from "../../theme/theme";

interface EarnedBonusesProps {
  productId: number;
  /** UAH, with the discount. */
  price: number;
  /** With the word and the explanation, for the page of a product. */
  isFull?: boolean;
}

/** "+5" and coins for a product, the same as in the app. Nothing when it gives none. */
export default function EarnedBonuses({ productId, price, isFull = false }: EarnedBonusesProps) {
  const info = useBonusInfo();
  const [isOpen, setIsOpen] = useState(false);
  const amount = bonusesFor(info, productId, price);
  if (!info || amount === 0) return null;
  const word = bonusWord(amount);

  return (
    <>
      <Box
        {...(isFull
          ? { component: "button", type: "button", onClick: () => setIsOpen(true), "aria-haspopup": "dialog" }
          : { component: "span", role: "img" })}
        aria-label={`Ви отримаєте ${amount} ${word}`}
        sx={{
          display: "inline-flex",
          alignItems: "center",
          flexShrink: 0,
          gap: isFull ? "8px" : "5px",
          p: isFull ? "8px 14px" : "4px 9px",
          border: "none",
          borderRadius: "999px",
          background: BONUS_GRADIENT,
          color: "#ffffff",
          fontFamily: "inherit",
          fontSize: isFull ? 20 : 13,
          fontWeight: 700,
          lineHeight: 1.2,
          whiteSpace: "nowrap",
          cursor: isFull ? "pointer" : undefined,
          "&:focus-visible": { outline: `2px solid ${colors.mainColor}`, outlineOffset: "2px" },
        }}
      >
        <GiftIcon />
        <span>
          +<BonusAmount points={amount} />
          {isFull && (
            <Box component="span" sx={{ fontSize: "0.75em", fontWeight: 600 }}>
              {" "}
              {word}
            </Box>
          )}
        </span>
        {isFull && <InfoIcon sx={{ fontSize: 22, ml: "2px" }} />}
      </Box>
      {isOpen && <AboutBonuses info={info} onClose={() => setIsOpen(false)} />}
    </>
  );
}
