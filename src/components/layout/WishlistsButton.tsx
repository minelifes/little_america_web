import Box from "@mui/material/Box";
import { Link, useLocation } from "react-router-dom";
import { BookmarkIcon } from "../wishlists/icons";
import { PINK } from "../wishlists/styles";
import { iconHoverSx } from "../../theme/interactions";
import { ROUTES } from "../../routes";

/** "Бажанки" in the header. On phones it is in the menu: there is no room next to the logo. */
export default function WishlistsButton() {
  const isHere = useLocation().pathname.startsWith("/wishlist");
  return (
    <Box
      component={Link}
      to={ROUTES.wishlists}
      aria-label="Бажанки"
      title="Бажанки"
      sx={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: "50%", color: isHere ? PINK : "#161616", ...iconHoverSx }}
    >
      <BookmarkIcon size={24} />
    </Box>
  );
}
