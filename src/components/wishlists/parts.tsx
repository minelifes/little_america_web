import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import type { SxProps } from "@mui/material/styles";
import certificateFront from "../../assets/certificate_front.webp";
import { storageImageUrl } from "../../api/constants";
import type { Wish } from "../../api/types";
import NetworkImage from "../common/NetworkImage";
import { iconHoverSx } from "../../theme/interactions";
import { CrossIcon } from "./icons";
import { DARK_PINK, SOFT } from "./styles";

/** The emoji of a list in a soft square. */
export function ListIcon({ icon, size, background = SOFT }: { icon: string; size: number; background?: string }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: `${Math.round(size * 0.28)}px`,
        backgroundColor: background,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.48,
        lineHeight: 1,
        fontFamily: '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif',
      }}
    >
      {icon}
    </Box>
  );
}

export function WishPicture({ wish }: { wish: Wish }) {
  if (wish.certificateSum !== undefined) {
    return <Box component="img" src={certificateFront} alt="Подарунковий сертифікат" sx={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />;
  }
  return <Picture url={wish.product?.image} alt={wish.product?.title} />;
}

/** Grey while there is no photo. */
export function Picture({ url, alt = "" }: { url?: string; alt?: string }) {
  return url ? <NetworkImage src={storageImageUrl(url)} alt={alt} /> : <Box sx={{ height: "100%", backgroundColor: "#F3F1F2" }} />;
}

export function WishDialog({ title, onClose, width = 440, children }: { title: string; onClose: () => void; width?: number; children: ReactNode }) {
  return (
    <Dialog
      open
      onClose={onClose}
      aria-labelledby="wish-dialog-title"
      slotProps={{ paper: { sx: { borderRadius: "20px", width: "100%", maxWidth: width, m: 2, maxHeight: "calc(100% - 32px)" } } }}
    >
      <Box sx={{ p: { xs: 2.5, sm: "26px" }, display: "flex", flexDirection: "column", gap: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <Box id="wish-dialog-title" component="h2" sx={{ m: 0, fontSize: 21, fontWeight: 700 }}>
            {title}
          </Box>
          <Box
            component="button"
            type="button"
            aria-label="Закрити"
            onClick={onClose}
            sx={{ width: 44, height: 44, m: "-10px", flexShrink: 0, p: 0, border: "none", borderRadius: "50%", background: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", ...iconHoverSx }}
          >
            <CrossIcon size={24} />
          </Box>
        </Box>
        {children}
      </Box>
    </Dialog>
  );
}

/** A pink action without a frame. */
export function TextButton({ children, onClick, disabled, sx }: { children: ReactNode; onClick: () => void; disabled?: boolean; sx?: SxProps }) {
  return (
    <Box
      component="button"
      type="button"
      disabled={disabled}
      onClick={onClick}
      sx={{
        minHeight: 44, px: 2, border: "none", borderRadius: "8px", background: "none", color: DARK_PINK, fontFamily: "inherit", fontSize: 14, fontWeight: 700,
        cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 1, "&:hover": { backgroundColor: SOFT }, ...(sx as object),
      }}
    >
      {children}
    </Box>
  );
}

/** A small square button next to a wide one. */
export function SquareButton({ label, onClick, children, disabled }: { label: string; onClick: (e: React.MouseEvent<HTMLElement>) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <Box
      component="button"
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      sx={{
        width: 44, height: 44, flexShrink: 0, p: 0, borderRadius: "6px", border: `1px solid ${disabled ? "#c4c4c4" : "#161616"}`, backgroundColor: "#ffffff",
        color: disabled ? "#c4c4c4" : "#161616", cursor: disabled ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center",
        "&:hover": { backgroundColor: disabled ? undefined : "#F3F1F2" },
      }}
    >
      {children}
    </Box>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  return children ? (
    <Box role="alert" sx={{ color: "#e53935", fontSize: 13 }}>
      {children}
    </Box>
  ) : null;
}
