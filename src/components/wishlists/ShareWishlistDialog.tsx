import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Switch from "@mui/material/Switch";
import { useWishlistChange } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import { wishlistApi } from "../../api/services";
import type { Wishlist, Wishlists } from "../../api/types";
import { shareLink } from "../../wishlists/wishlists";
import { colors } from "../../theme/theme";
import ToProductButton from "../common/ToProductButton";
import { CheckIcon, CopyIcon, LinkIcon, ShareIcon } from "./icons";
import { ErrorText, TextButton, WishDialog } from "./parts";
import { LINE, PINK } from "./styles";

/** Opening it makes the link. Guests can mark presents until the owner turns it off. */
export default function ShareWishlistDialog({ list, onClose }: { list: Wishlist; onClose: () => void }) {
  const change = useWishlistChange();
  const [isCopied, setIsCopied] = useState(false);
  const [isSure, setIsSure] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isAsked = useRef(false);

  const run = async (action: () => Promise<Wishlists>) => {
    setError(null);
    try {
      await change.mutateAsync(action);
      setIsCopied(false);
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося зберегти. Спробуйте ще раз."));
    }
  };

  useEffect(() => {
    if (list.shareId || isAsked.current) return;
    isAsked.current = true;
    void run(() => wishlistApi.share(list.id, true));
  });

  const link = list.shareId && shareLink(list.shareId);
  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
    } catch {
      setError("Не вдалося скопіювати. Виділіть посилання й скопіюйте його самі.");
    }
  };
  const send = async () => {
    if (!link) return;
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title: `${list.icon} ${list.title}`, url: link });
    } catch {
      // Closed without sending.
    }
  };

  return (
    <WishDialog title="Поділитися списком" width={460} onClose={onClose}>
      <Box component="label" sx={{ display: "flex", alignItems: "center", gap: 2, p: "14px 16px", border: `1px solid ${LINE}`, borderRadius: "18px", cursor: "pointer" }}>
        <Box sx={{ flex: 1 }}>
          <Box sx={{ fontSize: 15, fontWeight: 700 }}>Гості можуть позначати подарунки</Box>
          <Box sx={{ mt: "4px", fontSize: 13, lineHeight: 1.4, color: colors.additionalTextColor }}>
            Друзі побачать, що вже обрано, і не куплять однакове. Ви цього не побачите.
          </Box>
        </Box>
        <Switch
          checked={list.marksOn}
          disabled={change.isPending || !list.shareId}
          onChange={(e) => {
            const { checked } = e.target;
            void run(() => wishlistApi.share(list.id, checked));
          }}
          sx={{ "& .Mui-checked": { color: `${PINK} !important` }, "& .Mui-checked + .MuiSwitch-track": { backgroundColor: `${PINK} !important` } }}
        />
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, p: "6px 6px 6px 16px", minHeight: 56, borderRadius: "16px", backgroundColor: "#F3F1F2" }}>
        <LinkIcon size={20} color={colors.additionalTextColor} />
        <Box sx={{ flex: 1, minWidth: 0, fontSize: 13, overflowWrap: "anywhere" }}>{link ? link.replace("https://", "") : "Готуємо посилання…"}</Box>
        <Box
          component="button"
          type="button"
          aria-label={isCopied ? "Скопійовано" : "Скопіювати"}
          title={isCopied ? "Скопійовано" : "Скопіювати"}
          disabled={!link}
          onClick={() => void copy()}
          sx={{ width: 44, height: 44, p: 0, border: "none", borderRadius: "12px", backgroundColor: "#ffffff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          {isCopied ? <CheckIcon size={20} color="#1F7A45" /> : <CopyIcon size={20} />}
        </Box>
      </Box>
      <Box aria-live="polite" sx={{ fontSize: 13, color: "#1F7A45", "&:empty": { display: "none" } }}>
        {isCopied ? "Посилання скопійовано" : null}
      </Box>
      <ErrorText>{error}</ErrorText>
      <ToProductButton text="НАДІСЛАТИ ДРУЗЯМ" icon={(color) => <ShareIcon size={19} color={color} />} width="100%" height={48} disabled={!link} onClick={() => void send()} />
      <Box sx={{ textAlign: "center" }}>
        <TextButton
          disabled={!link || change.isPending}
          sx={{ mx: "auto" }}
          onClick={() => {
            if (!isSure) return setIsSure(true);
            setIsSure(false);
            void run(() => wishlistApi.replaceLink(list.id));
          }}
        >
          {isSure ? "Точно замінити?" : "Замінити посилання"}
        </TextButton>
        <Box sx={{ fontSize: 13, color: colors.additionalTextColor }}>Старе перестане працювати</Box>
      </Box>
    </WishDialog>
  );
}
