import Box from "@mui/material/Box";
import { keyframes } from "@mui/material/styles";

const bounce = keyframes`
  0%, 60%, 100% { transform: translateY(0); opacity: 0.35; }
  30% { transform: translateY(-7px); opacity: 1; }
`;
const fade = keyframes`
  0%, 60%, 100% { opacity: 0.35; }
  30% { opacity: 1; }
`;

/** Shows that the page is still checking something by itself. */
export default function WaitingDots({ text, color }: { text: string; color: string }) {
  return (
    <Box sx={{ mt: 3, display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5 }}>
      <Box aria-hidden sx={{ display: "flex", gap: 1, pt: "7px" }}>
        {[0, 1, 2].map((i) => (
          <Box
            key={i}
            sx={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              backgroundColor: color,
              animation: `${bounce} 1.4s ease-in-out ${i * 0.18}s infinite both`,
              "@media (prefers-reduced-motion: reduce)": { animationName: `${fade}` },
            }}
          />
        ))}
      </Box>
      <Box sx={{ fontSize: 13, fontWeight: 700 }}>{text}</Box>
    </Box>
  );
}
