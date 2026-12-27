import Box from "@mui/material/Box";
import { BORDER_COLOR, RatingStars } from "./RatingStars";
import { reviewDate } from "../../reviews/reviews";
import { colors } from "../../theme/theme";
import type { Review } from "../../api/types";

export default function ReviewCard({ review }: { review: Review }) {
  return (
    <Box component="article" sx={{ p: "14px", mb: "10px", borderRadius: "16px", border: `1px solid ${BORDER_COLOR}` }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box
          sx={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
        >
          {review.author}
        </Box>
        <Box component="time" dateTime={review.createdAt} sx={{ fontSize: 12, color: colors.additionalTextColor }}>
          {reviewDate(review.createdAt)}
        </Box>
      </Box>
      <Box sx={{ mt: "6px" }}>
        <RatingStars rating={review.rating} />
      </Box>
      {review.text && (
        <Box sx={{ mt: 1, fontSize: 14, lineHeight: 1.45, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
          {review.text}
        </Box>
      )}
    </Box>
  );
}
