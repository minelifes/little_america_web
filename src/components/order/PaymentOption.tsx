import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import { colors } from "../../theme/theme";
import visa from "../../assets/payments/visa.svg";
import mastercard from "../../assets/payments/mastercard.svg";
import applePay from "../../assets/payments/apple_pay.svg";
import googlePay from "../../assets/payments/google_pay.png";

const rose = { border: "#EDA1BA", background: "#FDF1F5", radio: "#B7446F", tile: "#F9D3DF" };

interface PaymentOptionProps {
  title: string;
  subtitle: string;
  /** What else the client should know about this way to pay. */
  note?: string;
  icon: ReactNode;
  /** Stands on the right, on a phone under the text. */
  trailing: ReactNode;
  /** The trailing part is small enough to stay on the right on a phone. */
  compact?: boolean;
  checked: boolean;
  onClick: () => void;
}

/** One way to pay as a card, drawn after the design from Vadym. */
export default function PaymentOption({ title, subtitle, note, icon, trailing, compact, checked, onClick }: PaymentOptionProps) {
  return (
    <Box
      component="button"
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onClick}
      sx={{
        display: "flex",
        flexWrap: { xs: compact ? "nowrap" : "wrap", sm: "nowrap" },
        alignItems: "center",
        columnGap: { xs: "12px", sm: "20px" },
        rowGap: "12px",
        width: "100%",
        px: { xs: "14px", sm: "20px" },
        py: "16px",
        border: `1.5px solid ${checked ? rose.border : "rgba(0,0,0,0.1)"}`,
        borderRadius: "14px",
        backgroundColor: checked ? rose.background : "#ffffff",
        color: colors.mainTextColor,
        cursor: "pointer",
        fontFamily: "inherit",
        textAlign: "left",
        transition: "background-color .15s, border-color .15s",
        "&:hover": { borderColor: rose.border },
        "&:focus-visible": { outline: `2px solid ${rose.radio}`, outlineOffset: "2px" },
      }}
    >
      <Box
        sx={{
          width: 22,
          height: 22,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: `2px solid ${checked ? rose.radio : "rgba(0,0,0,0.35)"}`,
          borderRadius: "50%",
        }}
      >
        {checked && <Box sx={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: rose.radio }} />}
      </Box>
      <Box sx={{ display: "flex", flexShrink: 0 }}>{icon}</Box>
      <Box sx={{ flex: "1 1 0", minWidth: 0 }}>
        <Box sx={{ fontSize: { xs: 14, sm: 15 }, fontWeight: 700, lineHeight: 1.4 }}>{title}</Box>
        <Box sx={{ mt: "4px", fontSize: 13, lineHeight: 1.5, color: colors.additionalTextColor }}>{subtitle}</Box>
        {note && <Box sx={{ mt: "8px", fontSize: 13, lineHeight: 1.5 }}>{note}</Box>}
      </Box>
      <Box sx={{ flexShrink: 0, ml: compact ? 0 : { xs: "78px", sm: 0 } }}>{trailing}</Box>
    </Box>
  );
}

const Line = ({ size, children }: { size: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

export const CardIcon = () => (
  <Line size={32}>
    <rect x="2" y="4.5" width="20" height="15" rx="2.5" />
    <path d="M2 8.5h20M2 10.5h20M5.5 15.5h4" />
  </Line>
);

/** Banknotes: the order is paid when the client takes it. */
export const CashIcon = () => (
  <Line size={32}>
    <rect x="2" y="4.5" width="17" height="11" rx="2" />
    <circle cx="10.5" cy="10" r="2.5" />
    <path d="M5 10h.01M16 10h.01M22 8.5v8a2 2 0 0 1-2 2H5.5" />
  </Line>
);

const Badge = ({ children }: { children: ReactNode }) => (
  <Box sx={{ width: 44, height: 40, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "14px", backgroundColor: rose.tile }}>
    <Line size={26}>{children}</Line>
  </Box>
);

export const ParcelBadge = () => (
  <Badge>
    <path d="m12 2.5 8.5 4.7v9.6L12 21.5l-8.5-4.7V7.2L12 2.5Z" />
    <path d="m3.5 7.2 8.5 4.7 8.5-4.7M12 11.9v9.6M7.7 4.9l8.5 4.7" />
  </Badge>
);

export const StoreBadge = () => (
  <Badge>
    <path d="M4.5 11.5V20h15v-8.5M9.5 20v-5h5v5" />
    <path d="M4.5 4h15l2 5a2.4 2.4 0 0 1-4.75 0 2.4 2.4 0 0 1-4.75 0 2.4 2.4 0 0 1-4.75 0A2.4 2.4 0 0 1 2.5 9l2-5Z" />
  </Badge>
);

const logos = [
  { src: visa, name: "Visa", height: 15 },
  { src: mastercard, name: "Mastercard", height: 20 },
  { src: applePay, name: "Apple Pay", height: 26, bare: true },
  { src: googlePay, name: "Google Pay", height: 17 },
];

export const PaymentLogos = () => (
  <Box sx={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
    {logos.map(({ src, name, height, bare }) => (
      <Box
        key={name}
        sx={{
          height: 28,
          minWidth: 42,
          px: bare ? 0 : "7px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "8px",
          border: bare ? "none" : "1px solid rgba(0,0,0,0.08)",
          backgroundColor: bare ? "transparent" : "#ffffff",
        }}
      >
        <img src={src} alt={name} style={{ height, display: "block" }} />
      </Box>
    ))}
  </Box>
);
