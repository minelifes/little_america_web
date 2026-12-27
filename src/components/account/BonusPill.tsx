import Box from "@mui/material/Box";
import { RECEIPT_ACCENT_PINK } from "./ReceiptView";

// Small "Б {points}" pill — the drawer's AccountScreen has its own fancier
// version of the same idea.
export default function BonusPill({ points, isLarge = false }: { points: number; isLarge?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        backgroundColor: RECEIPT_ACCENT_PINK,
        color: "#ffffff",
        borderRadius: "999px",
        fontSize: isLarge ? 20 : 13,
        fontWeight: 700,
        whiteSpace: "nowrap",
        px: isLarge ? "18px" : "12px",
        py: "6px",
      }}
    >
      Б {points}
    </Box>
  );
}
