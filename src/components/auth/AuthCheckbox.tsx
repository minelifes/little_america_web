import Box from "@mui/material/Box";
import CheckIcon from "@mui/icons-material/Check";
import { colors } from "../../theme/theme";

interface AuthCheckboxProps {
  label: string;
  /** Ends the label and opens in a new tab. It is outside of the button, so a click on it does not switch the checkbox. */
  link?: { text: string; href: string };
  checked: boolean;
  onClick: () => void;
}

// Matches the reference screenshot's "Зберегти данні" checkbox — same
// rounded-square visual pattern as OrderDeliveryStep's PaymentOption.
export default function AuthCheckbox({ label, link, checked, onClick }: AuthCheckboxProps) {
  const button = (
    <Box
      component="button"
      type="button"
      aria-label={link && `${label} ${link.text}`}
      onClick={onClick}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        background: "none",
        border: "none",
        cursor: "pointer",
        p: 0,
        fontFamily: "inherit",
      }}
    >
      <Box
        sx={{
          width: 20,
          height: 20,
          borderRadius: "4px",
          border: `1.5px solid ${checked ? colors.mainColor : "rgba(0,0,0,0.3)"}`,
          backgroundColor: checked ? colors.mainColor : "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {checked && <CheckIcon sx={{ fontSize: 14, color: "#ffffff" }} />}
      </Box>
      <Box component="span" sx={{ fontSize: 13, textAlign: "left", color: colors.mainTextColor }}>
        {label}
      </Box>
    </Box>
  );
  if (!link) return button;
  return (
    // A link that wraps on a phone starts below the text, not below the checkbox.
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: "4px", pl: "30px", "& > button": { ml: "-30px" } }}>
      {button}
      <Box component="a" href={link.href} target="_blank" rel="noreferrer" sx={{ fontSize: 13, color: colors.mainTextColor }}>
        {link.text}
      </Box>
    </Box>
  );
}
