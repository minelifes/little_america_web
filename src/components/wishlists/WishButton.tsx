import { useState } from "react";
import Box from "@mui/material/Box";
import { useAuth } from "../../auth/AuthContext";
import { useWishlists } from "../../api/hooks";
import AddToWishlistDialog, { type WishedProduct } from "./AddToWishlistDialog";
import { BookmarkAddedIcon, BookmarkAddIcon } from "./icons";
import { LINE } from "./styles";

/** The bookmark of a product. With [top] it is in the corner of a card. */
export default function WishButton({ product, smellId, top }: { product: WishedProduct; smellId?: number; top?: number }) {
  const { isLoggedIn, open } = useAuth();
  const { data } = useWishlists();
  const [isAdding, setIsAdding] = useState(false);
  const isAdded = data?.mine.some((list) => list.items.some((wish) => wish.productId === product.id)) ?? false;
  const label = isAdded ? "Уже в бажанках" : "Додати до бажанок";

  return (
    <>
      <Box
        component="button"
        type="button"
        aria-label={label}
        title={label}
        onClick={() => (isLoggedIn ? setIsAdding(true) : open(undefined, "Увійдіть, щоб зберігати бажанки."))}
        sx={{
          ...(top !== undefined && { position: "absolute", top, right: 8, zIndex: 1 }),
          width: 44, height: 44, flexShrink: 0, p: 0, borderRadius: "50%", border: `1px solid ${LINE}`, backgroundColor: "#ffffff", color: "#161616",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", "&:hover": { backgroundColor: "#F6F4F5" },
        }}
      >
        {isAdded ? <BookmarkAddedIcon size={21} /> : <BookmarkAddIcon size={21} />}
      </Box>
      {isAdding && <AddToWishlistDialog product={product} smellId={smellId} onClose={() => setIsAdding(false)} />}
    </>
  );
}
