import Box from "@mui/material/Box";
import { useLikes } from "../../likes/useLikes";
import { HeartIcon, HeartOutlineIcon } from "../wishlists/icons";
import { LINE } from "../wishlists/styles";

/** The heart of a product. With [top] it is in the corner of a card. */
export default function LikeButton({ productId, top }: { productId: number; top?: number }) {
  const { ids, toggle } = useLikes();
  const isLiked = ids.includes(productId);
  const label = isLiked ? "Прибрати з обраного" : "Додати в обране";

  return (
    <Box
      component="button"
      type="button"
      aria-label={label}
      title={label}
      onClick={() => toggle(productId)}
      sx={{
        ...(top !== undefined && { position: "absolute", top, right: 8, zIndex: 1 }),
        width: 44, height: 44, flexShrink: 0, p: 0, borderRadius: "50%", border: `1px solid ${LINE}`, backgroundColor: "#ffffff", color: "#161616",
        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", "&:hover": { backgroundColor: "#F6F4F5" },
      }}
    >
      {isLiked ? <HeartIcon size={23} /> : <HeartOutlineIcon size={21} />}
    </Box>
  );
}
