import Box from "@mui/material/Box";
import { sumSize } from "../../certificates/certificate";
import front from "../../assets/certificate_front.webp";
import back from "../../assets/certificate_back.webp";

const page = {
  containerType: "inline-size",
  position: "relative",
  aspectRatio: "175.748 / 289.134",
  backgroundColor: "#ffffff",
  backgroundPosition: "center",
  backgroundSize: "100% 100%",
  borderRadius: "10px",
  boxShadow: "0 10px 30px rgba(138,15,67,0.19)",
  color: "#111111",
  overflow: "hidden",
} as const;

/** The front side as it is printed. The positions are those of the PDF, see CertificatePdf.kt on the server. */
export function CertificateFront({ sum, greeting }: { sum: number; greeting?: string }) {
  return (
    <Box role="img" aria-label={`Сертифікат на ${sum} грн`} sx={{ ...page, backgroundImage: `url(${front})` }}>
      <Box sx={{ position: "absolute", left: "39.83%", top: "65.7%", fontSize: "9.1cqw", fontWeight: 700, lineHeight: 1.2, whiteSpace: "nowrap" }}>
        {sum > 0 && <span style={{ fontSize: `${sumSize(sum)}cqw` }}>{sum} грн</span>}
      </Box>
      <Box
        sx={{
          position: "absolute",
          left: "7%",
          right: "7%",
          top: "73.5%",
          height: "23%",
          display: "grid",
          placeItems: "center",
          textAlign: "center",
          fontSize: "5.4cqw",
          lineHeight: 1.3,
          overflowWrap: "anywhere",
        }}
      >
        {greeting}
      </Box>
    </Box>
  );
}

/** The back side with the number. Before the payment there is none. */
export function CertificateBack({ number }: { number?: string }) {
  return (
    <Box role="img" aria-label={number ? `Номер ${number}` : "Зворот сертифіката"} sx={{ ...page, backgroundImage: `url(${back})` }}>
      <Box sx={{ position: "absolute", left: "62.6%", top: "89.2%", fontSize: "5.12cqw", lineHeight: 1.2, whiteSpace: "nowrap" }}>
        {number ?? "••••••••"}
      </Box>
    </Box>
  );
}

/** Both sides next to each other. */
export function CertificatePair({ sum, greeting, number }: { sum: number; greeting?: string; number?: string }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(2, minmax(0, 200px))",
        justifyContent: "center",
        gap: 2,
        p: { xs: 2, sm: 3 },
        borderRadius: "14px",
        backgroundColor: "#fdeff3",
      }}
    >
      <CertificateFront sum={sum} greeting={greeting} />
      <CertificateBack number={number} />
    </Box>
  );
}
