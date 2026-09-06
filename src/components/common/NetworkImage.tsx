import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import { colors } from "../../theme/theme";

interface NetworkImageProps {
  src: string;
  alt?: string;
  radius?: number;
  fit?: "cover" | "contain" | "fill";
  sx?: SxProps<Theme>;
  /** Set on the single image expected to be the page's LCP element (e.g.
   * the first card in Home's above-the-fold product grid) — everywhere
   * else defaults to lazy, which is right for images below the fold or
   * behind a click (product grids further down a page, gallery thumbnails,
   * etc). Lighthouse's "LCP request discovery" flagged exactly this: a
   * lazy-loaded image can't be the LCP element without hurting LCP, since
   * the browser deliberately delays even starting the fetch for it. */
  priority?: boolean;
}

// Ported from lib/resources/widgets/app_network_image.dart — a rounded,
// white-backed image container with a fallback icon on error.
export default function NetworkImage({
  src,
  alt = "",
  radius = 16,
  fit = "cover",
  sx,
  priority = false,
}: NetworkImageProps) {
  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        height: "100%",
        borderRadius: `${radius}px`,
        overflow: "hidden",
        backgroundColor: "#ffffff",
        ...sx,
      }}
    >
      <Box
        component="img"
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
          (e.currentTarget as HTMLImageElement).style.display = "none";
        }}
        sx={{
          width: "100%",
          height: "100%",
          objectFit: fit,
          display: "block",
          color: colors.mainTextColor,
        }}
      />
    </Box>
  );
}
