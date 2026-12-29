import { useState } from "react";
import Box from "@mui/material/Box";
import { useProduct, useWishlistChange, useWishlists } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import { wishlistApi } from "../../api/services";
import type { Wishlist } from "../../api/types";
import { dayText, wishCount } from "../../wishlists/wishlists";
import { colors } from "../../theme/theme";
import ToProductButton from "../common/ToProductButton";
import WishlistEditorDialog from "./WishlistEditorDialog";
import { CheckIcon, PlusIcon } from "./icons";
import { ErrorText, ListIcon, Picture, WishDialog } from "./parts";
import { DARK_PINK, LINE, PINK, SOFT } from "./styles";

export interface WishedProduct {
  id: number;
  title: string;
  /** With the discount. */
  price: number;
  image: string;
}

/** Puts a product into one or several lists, and takes it out of them. */
export default function AddToWishlistDialog({ product, smellId, onClose }: { product: WishedProduct; smellId?: number; onClose: () => void }) {
  const { data, error: loadError } = useWishlists();
  const { data: full } = useProduct(product.id);
  const change = useWishlistChange();
  const lists = data?.mine;
  const wished = lists?.flatMap((l) => l.items).find((w) => w.productId === product.id);
  // Undefined until the client chooses, null is "any".
  const [picked, setPicked] = useState<number | null | undefined>(smellId);
  const smell = picked === undefined ? (wished?.smellId ?? null) : picked;
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const itemIn = (list: Wishlist) => list.items.find((w) => w.productId === product.id && (w.smellId ?? null) === smell);
  const isOn = (list: Wishlist) => changed[list.id] ?? itemIn(list) !== undefined;

  const save = async () => {
    setError(null);
    try {
      for (const list of lists ?? []) {
        const item = itemIn(list);
        if (isOn(list) === (item !== undefined)) continue;
        await change.mutateAsync(() => (item ? wishlistApi.take(list.id, item.id) : wishlistApi.add(list.id, { productId: product.id, smellId: smell ?? undefined })));
      }
      onClose();
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося зберегти. Спробуйте ще раз."));
    }
  };

  if (isCreating) {
    return (
      <WishlistEditorDialog
        onClose={() => setIsCreating(false)}
        onSaved={(lists) => {
          const created = lists.mine.find((l) => !data?.mine.some((old) => old.id === l.id));
          if (created) setChanged({ ...changed, [created.id]: true });
          setIsCreating(false);
        }}
      />
    );
  }

  return (
    <WishDialog title="Додати до бажанок" onClose={onClose}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 64, height: 64, flexShrink: 0, borderRadius: "14px", overflow: "hidden" }}>
          <Picture url={product.image} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ fontSize: 15, fontWeight: 700 }}>{product.title}</Box>
          <Box sx={{ mt: "3px", fontSize: 13, color: colors.additionalTextColor }}>{product.price.toFixed(2)} ₴</Box>
        </Box>
      </Box>

      {full && full.smells && full.smells.length > 0 && (
        <Box role="radiogroup" aria-label="Варіант" sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {[{ id: null, title: "Будь-який" }, ...full.smells].map((option) => {
            const active = option.id === smell;
            return (
              <Box
                key={option.id ?? "any"}
                component="button"
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setPicked(option.id);
                  setChanged({});
                }}
                sx={{
                  minHeight: 38, px: "14px", borderRadius: "12px", border: `1px solid ${active ? "#161616" : "#D9D0D3"}`, backgroundColor: active ? "#161616" : "#ffffff",
                  color: active ? "#ffffff" : "#161616", fontFamily: "inherit", fontSize: 13, cursor: "pointer",
                }}
              >
                {option.title}
              </Box>
            );
          })}
        </Box>
      )}

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        {lists?.map((list) => {
          const active = isOn(list);
          return (
            <Box
              key={list.id}
              component="button"
              type="button"
              role="checkbox"
              aria-checked={active}
              onClick={() => setChanged({ ...changed, [list.id]: !active })}
              sx={{
                display: "flex", alignItems: "center", gap: 1.5, p: "9px 12px", width: "100%", textAlign: "left", fontFamily: "inherit", color: "inherit", cursor: "pointer",
                border: `1px solid ${active ? PINK : LINE}`, borderRadius: "18px", backgroundColor: active ? SOFT : "#ffffff",
              }}
            >
              <ListIcon icon={list.icon} size={44} background={active ? "#ffffff" : SOFT} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ fontSize: 15, fontWeight: 700, overflowWrap: "anywhere" }}>{list.title}</Box>
                <Box sx={{ fontSize: 12.5, color: colors.additionalTextColor }}>
                  {[wishCount(list.items.length), list.eventDate && dayText(list.eventDate)].filter(Boolean).join(" · ")}
                </Box>
              </Box>
              <Box
                sx={{
                  width: 26, height: 26, flexShrink: 0, borderRadius: "8px", border: active ? "none" : "1.5px solid #8E8A8C", backgroundColor: active ? PINK : "transparent",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                {active && <CheckIcon size={18} color="#ffffff" />}
              </Box>
            </Box>
          );
        })}
        <Box
          component="button"
          type="button"
          disabled={!lists}
          onClick={() => setIsCreating(true)}
          sx={{
            minHeight: 58, display: "flex", alignItems: "center", justifyContent: "center", gap: 1.25, border: `1.5px dashed ${PINK}`, borderRadius: "18px", backgroundColor: "#ffffff",
            color: DARK_PINK, fontFamily: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer", "&:hover": { backgroundColor: SOFT },
          }}
        >
          <PlusIcon size={21} />
          Створити новий
        </Box>
      </Box>
      <ErrorText>{error ?? (loadError && !lists ? "Не вдалося завантажити списки." : null)}</ErrorText>
      <ToProductButton text={change.isPending ? "ЗАЧЕКАЙТЕ…" : "ГОТОВО"} icon={() => null} width="100%" height={48} disabled={change.isPending || !lists} onClick={() => void save()} />
    </WishDialog>
  );
}
