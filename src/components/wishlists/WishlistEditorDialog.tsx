import { useState } from "react";
import Box from "@mui/material/Box";
import { useWishlistChange } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import { wishlistApi } from "../../api/services";
import type { Wishlist, Wishlists } from "../../api/types";
import { firstEmoji, LIST_ICONS, MORE_ICONS } from "../../wishlists/wishlists";
import { colors } from "../../theme/theme";
import FlatTextField from "../common/FlatTextField";
import ToProductButton from "../common/ToProductButton";
import { PlusIcon } from "./icons";
import { ErrorText, ListIcon, TextButton, WishDialog } from "./parts";
import { LINE, PINK, SOFT } from "./styles";

const label = { fontSize: 14, fontWeight: 700, mb: 1 } as const;
const hint = { mt: "6px", fontSize: 13, color: colors.additionalTextColor } as const;

/** A new list, or the name, icon and day of an old one. */
export default function WishlistEditorDialog({
  list,
  onClose,
  onSaved,
  onDelete,
}: {
  list?: Wishlist;
  onClose: () => void;
  onSaved: (lists: Wishlists) => void;
  onDelete?: () => void;
}) {
  const change = useWishlistChange();
  const [title, setTitle] = useState(list?.title ?? "");
  const [icon, setIcon] = useState(list?.icon ?? LIST_ICONS[0]);
  const [date, setDate] = useState(list?.eventDate ?? "");
  const [isMore, setIsMore] = useState(false);
  const [isSure, setIsSure] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    try {
      onSaved(await change.mutateAsync(() => wishlistApi.save({ title: title.trim(), icon, eventDate: date || undefined }, list?.id)));
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося зберегти. Спробуйте ще раз."));
    }
  };

  const choice = (emoji: string) => (
    <Box
      key={emoji}
      component="button"
      type="button"
      role="radio"
      aria-checked={emoji === icon}
      aria-label={emoji}
      onClick={() => setIcon(emoji)}
      sx={{
        aspectRatio: "1", p: 0, borderRadius: "14px", border: emoji === icon ? `2px solid ${PINK}` : `1px solid ${LINE}`, backgroundColor: emoji === icon ? SOFT : "#ffffff",
        fontSize: 24, lineHeight: 1, cursor: "pointer", fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif',
      }}
    >
      {emoji}
    </Box>
  );
  const grid = { display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 1 } as const;

  return (
    <WishDialog title={list ? "Змінити список" : "Новий список"} onClose={onClose}>
      <Box
        component="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && !change.isPending) void save();
        }}
        sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
      >
        <Box sx={{ display: "flex", justifyContent: "center" }}>
          <ListIcon icon={icon} size={96} />
        </Box>
        <Box>
          <Box sx={label}>Назва</Box>
          <FlatTextField placeholder="День народження" value={title} autoFocus={!list} inputProps={{ "aria-label": "Назва", maxLength: 100 }} onChange={(e) => setTitle(e.target.value)} />
        </Box>
        <Box>
          <Box sx={label}>Іконка</Box>
          <Box role="radiogroup" aria-label="Іконка" sx={grid}>
            {LIST_ICONS.map(choice)}
            <Box
              component="button"
              type="button"
              aria-label="Більше емодзі"
              aria-expanded={isMore}
              onClick={() => setIsMore(!isMore)}
              sx={{ aspectRatio: "1", p: 0, borderRadius: "14px", border: `1.5px dashed ${PINK}`, backgroundColor: "#ffffff", color: PINK, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
            >
              <PlusIcon size={22} />
            </Box>
          </Box>
          {isMore && (
            <Box sx={{ mt: 1.5 }}>
              <FlatTextField
                placeholder="Вставте будь-яке емодзі"
                value={LIST_ICONS.includes(icon) || MORE_ICONS.includes(icon) ? "" : icon}
                inputProps={{ "aria-label": "Своє емодзі" }}
                onChange={(e) => {
                  // The last one: the field may still have the old one before it.
                  const typed = firstEmoji([...new Intl.Segmenter("uk").segment(e.target.value)].map((s) => s.segment).reverse().join(""));
                  if (typed) setIcon(typed);
                }}
              />
              <Box role="radiogroup" aria-label="Більше емодзі" sx={{ ...grid, mt: 1, maxHeight: 210, overflowY: "auto" }}>
                {MORE_ICONS.map(choice)}
              </Box>
            </Box>
          )}
        </Box>
        <Box>
          <Box sx={label}>
            Дата події <Box component="span" sx={{ fontWeight: 400, color: colors.additionalTextColor }}>(необов’язково)</Box>
          </Box>
          <FlatTextField type="date" value={date} inputProps={{ "aria-label": "Дата події" }} onChange={(e) => setDate(e.target.value)} />
          <Box sx={hint}>Покажемо відлік і нагадаємо друзям</Box>
        </Box>
        <ErrorText>{error}</ErrorText>
        <ToProductButton text={change.isPending ? "ЗАЧЕКАЙТЕ…" : list ? "ЗБЕРЕГТИ" : "СТВОРИТИ"} icon={() => null} width="100%" height={48} disabled={!title.trim() || change.isPending} />
        {onDelete && (
          <TextButton onClick={() => (isSure ? onDelete() : setIsSure(true))}>{isSure ? "Точно видалити список?" : "Видалити список"}</TextButton>
        )}
      </Box>
    </WishDialog>
  );
}
