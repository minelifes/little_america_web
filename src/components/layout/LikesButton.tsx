import Box from "@mui/material/Box";
import { Link, useLocation } from "react-router-dom";
import { HeartOutlineIcon } from "../wishlists/icons";
import { PINK } from "../wishlists/styles";
import { iconHoverSx } from "../../theme/interactions";
import { ROUTES } from "../../routes";

/** "Обране" in the header. "Бажанки" are the second tab there. On phones both are in the menu: there is no room next to the logo. */
export default function LikesButton() {
  const { pathname } = useLocation();
  const isHere = [ROUTES.likes, ROUTES.wishlists].some((route) => pathname.startsWith(route));
  return (
    <Box
      component={Link}
      to={ROUTES.likes}
      aria-label="Обране"
      title="Обране"
      sx={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: "50%", color: isHere ? PINK : "#161616", ...iconHoverSx }}
    >
      <HeartOutlineIcon size={24} />
    </Box>
  );
}
