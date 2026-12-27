import Box from "@mui/material/Box";
import BonusPill from "../account/BonusPill";
import { colors } from "../../theme/theme";

/** Between what is bought for money and what is taken for bonuses. */
export default function BonusDivider({ left }: { left?: number }) {
  const line = <Box sx={{ flex: 1, height: "1px", backgroundColor: "rgba(0,0,0,0.12)" }} />;
  return (
    <Box sx={{ py: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        {line}
        <Box component="span" sx={{ fontSize: 13, fontWeight: 700 }}>
          За бонуси
        </Box>
        {line}
      </Box>
      {left !== undefined && (
        <Box sx={{ mt: 1.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 1 }}>
          <Box component="span" sx={{ fontSize: 13, color: colors.additionalTextColor }}>
            Залишок бонусів:
          </Box>
          <BonusPill points={left} />
        </Box>
      )}
    </Box>
  );
}
