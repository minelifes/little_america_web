import Box from "@mui/material/Box";
import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "../../routes";
import { colors } from "../../theme/theme";
import { LINE } from "../wishlists/styles";

const SIDES = [
  { text: "Обране", to: ROUTES.likes },
  { text: "Бажанки", to: ROUTES.wishlists },
];

/** "Обране | Бажанки", as in the app. */
export default function LikesSwitch() {
  const { pathname } = useLocation();
  return (
    <Box component="nav" aria-label="Обране та бажанки" sx={{ maxWidth: 480, height: 48, mx: "auto", mb: "30px", p: "4px", boxSizing: "border-box", display: "flex", borderRadius: "16px", backgroundColor: LINE }}>
      {SIDES.map(({ text, to }) => {
        const isHere = pathname === to;
        return (
          <Box
            key={to}
            component={Link}
            to={to}
            aria-current={isHere ? "page" : undefined}
            sx={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "12px", fontSize: 14.5, fontWeight: 600, textDecoration: "none",
              color: isHere ? "#161616" : colors.additionalTextColor, backgroundColor: isHere ? "#ffffff" : "transparent", boxShadow: isHere ? "0 1px 3px rgba(0,0,0,0.2)" : "none",
              "&:hover": { color: "#161616" },
            }}
          >
            {text}
          </Box>
        );
      })}
    </Box>
  );
}
