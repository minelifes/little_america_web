import Box from "@mui/material/Box";
import CoinsIcon from "../common/CoinsIcon";
import { BONUS_GRADIENT, numberText } from "../../bonuses/bonuses";

/** The number and coins. */
export function BonusAmount({ points }: { points: number }) {
  return (
    <Box component="span" sx={{ whiteSpace: "nowrap" }}>
      {numberText(points)}
      {"\u00A0"}
      <CoinsIcon />
    </Box>
  );
}

/** A small balance or a price in bonuses. */
export default function BonusPill({ points }: { points: number }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        background: BONUS_GRADIENT,
        color: "#ffffff",
        borderRadius: "999px",
        fontSize: 13,
        fontWeight: 700,
        px: "12px",
        py: "6px",
      }}
    >
      <BonusAmount points={points} />
    </Box>
  );
}
