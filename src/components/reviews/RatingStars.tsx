import Box from "@mui/material/Box";
import StarRounded from "@mui/icons-material/StarRounded";
import { useProductRating } from "../../api/hooks";
import { reviewsWord, scoreText } from "../../reviews/reviews";
import { colors } from "../../theme/theme";

export const STAR_COLOR = "#FFA800";
export const PINK_COLOR = "#F5146B";
export const BORDER_COLOR = "rgba(0,0,0,0.12)";

/** Five stars of one review. */
export function RatingStars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <Box role="img" aria-label={`Оцінка ${rating} з 5`} sx={{ display: "inline-flex" }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <StarRounded key={i} sx={{ fontSize: size, color: i <= rating ? STAR_COLOR : BORDER_COLOR }} />
      ))}
    </Box>
  );
}

/** "★ 4.9 (256 відгуків)" of the product page; `compact` is "★ 4.9 (256)" of the product cards. */
export function RatingSummary({ productId, compact = false }: { productId: number; compact?: boolean }) {
  const { data } = useProductRating(productId);
  const rating = data?.rating ?? 5;
  const total = data?.total ?? 0;
  return (
    <Box
      sx={{ display: "flex", alignItems: "center", gap: compact ? "3px" : "5px", minWidth: 0 }}
      aria-label={`Оцінка ${scoreText(rating)} з 5, ${total} ${reviewsWord(total)}`}
    >
      <StarRounded aria-hidden sx={{ fontSize: compact ? 17 : 22, color: STAR_COLOR, flexShrink: 0 }} />
      <Box
        component="span"
        aria-hidden
        sx={{
          fontWeight: 700,
          fontSize: compact ? 12.5 : 15,
          color: compact ? colors.mainTextColor : PINK_COLOR,
        }}
      >
        {scoreText(rating)}
      </Box>
      <Box
        component="span"
        aria-hidden
        sx={{
          fontSize: compact ? 12 : 14,
          color: colors.additionalTextColor,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {compact ? `(${total})` : `(${total} ${reviewsWord(total)})`}
      </Box>
    </Box>
  );
}
