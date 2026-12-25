import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import { colors } from "../../theme/theme";
import { placeText, recipientText } from "../../order/addresses";
import type { ClientAddress } from "../../api/types";

export function AddressText({ address, extra }: { address: ClientAddress; extra?: ReactNode }) {
  const recipient = recipientText(address);
  return (
    <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
      <Box sx={{ fontSize: 14, fontWeight: 700 }}>
        {address.title || placeText(address)}
        {address.main && (
          <Box component="span" sx={{ ml: 1, fontSize: 12, fontWeight: 400, color: colors.additionalTextColor }}>
            Основна
          </Box>
        )}
      </Box>
      {address.title && <Box sx={{ mt: "4px", fontSize: 13 }}>{placeText(address)}</Box>}
      {recipient && <Box sx={{ mt: "4px", fontSize: 13, color: colors.additionalTextColor }}>Отримувач: {recipient}</Box>}
      {extra}
    </Box>
  );
}

export function AddressOption({
  title,
  checked,
  onClick,
}: {
  title: ReactNode;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        width: "100%",
        p: 2,
        borderRadius: "10px",
        border: `1.5px solid ${checked ? colors.mainColor : "rgba(0,0,0,0.12)"}`,
        background: "none",
        color: colors.mainTextColor,
        cursor: "pointer",
        fontFamily: "inherit",
        fontSize: 14,
        textAlign: "left",
      }}
    >
      <Box
        sx={{
          width: 20,
          height: 20,
          flexShrink: 0,
          boxSizing: "border-box",
          borderRadius: "50%",
          border: checked ? `6px solid ${colors.mainColor}` : "1.5px solid rgba(0,0,0,0.3)",
        }}
      />
      {title}
    </Box>
  );
}

export default function AddressCard({
  address,
  checked,
  onClick,
}: {
  address: ClientAddress;
  checked: boolean;
  onClick: () => void;
}) {
  return <AddressOption title={<AddressText address={address} />} checked={checked} onClick={onClick} />;
}
