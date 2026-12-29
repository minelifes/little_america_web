import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import { Link } from "react-router-dom";
import type { Wish } from "../../api/types";
import { canBuyWish, wishAbout, wishPrice, wishTitle } from "../../wishlists/wishlists";
import { colors } from "../../theme/theme";
import { ROUTES } from "../../routes";
import { HeartIcon } from "./icons";
import { WishPicture } from "./parts";
import { DARK_PINK } from "./styles";

export const wishGrid = { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(236px, 100%), 1fr))", gap: "32px 20px" } as const;

/** A wish as a card. [children] is what can be done with it. */
export default function WishCard({ wish, isTaken = false, children }: { wish: Wish; isTaken?: boolean; children: ReactNode }) {
  const price = wishPrice(wish);
  const to = wish.certificateSum !== undefined ? ROUTES.certificates : wish.product?.available ? `${ROUTES.product}${wish.product.id}` : undefined;
  const about = wishAbout(wish);
  const left = wish.product?.left;
  const content = (
    <>
      <Box sx={{ height: 200, opacity: isTaken ? 0.5 : 1, borderRadius: "16px", overflow: "hidden" }}>
        <WishPicture wish={wish} />
      </Box>
      <Box sx={{ mt: "14px", fontSize: 16, fontWeight: 700, lineHeight: 1.3, overflowWrap: "anywhere" }}>{wishTitle(wish)}</Box>
    </>
  );
  return (
    <Box component="article" sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {to ? (
        <Box component={Link} to={to} state={wish.certificateSum !== undefined ? { sum: wish.certificateSum } : undefined} sx={{ color: "inherit", textDecoration: "none" }}>
          {content}
        </Box>
      ) : (
        <Box>{content}</Box>
      )}
      {about && <Box sx={{ fontSize: 13, color: colors.additionalTextColor }}>{about}</Box>}
      {wish.wanted && (
        <Box sx={{ display: "flex", alignItems: "center", gap: "4px", fontSize: 12, fontWeight: 700, color: DARK_PINK }}>
          <HeartIcon />
          Дуже хочу
        </Box>
      )}
      {wish.note && <Box sx={{ fontSize: 13, overflowWrap: "anywhere" }}>«{wish.note}»</Box>}
      <Box sx={{ flex: 1 }} />
      <Box sx={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 1.5 }}>
        {price !== undefined && <Box sx={{ fontSize: 16, fontWeight: 700 }}>{price.toFixed(2)} ₴</Box>}
        {!canBuyWish(wish) ? (
          <Box sx={{ fontSize: 13, fontWeight: 700, color: "#d32f2f" }}>Немає в наявності</Box>
        ) : (
          left && <Box sx={{ fontSize: 13, fontWeight: 700, color: DARK_PINK }}>{left === 1 ? "Залишилась 1 шт." : `Залишилось ${left} шт.`}</Box>
        )}
      </Box>
      {children}
    </Box>
  );
}
