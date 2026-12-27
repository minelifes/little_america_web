import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { useQueryClient } from "@tanstack/react-query";
import GradientLine from "../common/GradientLine";
import ReviewCard from "./ReviewCard";
import ReviewDialog from "./ReviewDialog";
import { BORDER_COLOR, RatingSummary } from "./RatingStars";
import { useProductReviews } from "../../api/hooks";
import { useAuth } from "../../auth/AuthContext";
import { colors } from "../../theme/theme";
import type { ProductRating } from "../../api/types";

/** Approved reviews under the product, and the button to write one. Always shown. */
export default function ReviewsSection({ productId }: { productId: number }) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const [writing, setWriting] = useState(false);
  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useProductReviews(productId);
  const first = data?.pages[0];
  const reviews = data?.pages.flatMap((p) => p.content) ?? [];

  // The score above is the same as the one of the list.
  useEffect(() => {
    if (!first) return;
    queryClient.setQueryData<ProductRating>(["reviews", "rating", productId], {
      productId,
      rating: first.rating,
      total: first.total,
    });
  }, [first, productId, queryClient]);

  const write = () => {
    if (auth.isLoggedIn) setWriting(true);
    else auth.open("loginPhone", "Увійдіть, щоб написати відгук.");
  };

  return (
    <Box component="section" id="reviews" aria-labelledby="reviews-title" sx={{ mt: 6, scrollMarginTop: 140 }}>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
        <Box id="reviews-title" component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 700 }}>
          Відгуки
        </Box>
        <RatingSummary productId={productId} />
      </Box>
      <GradientLine padding="8px 0 16px 0" />

      <Box sx={{ display: "flex", flexDirection: { xs: "column", md: "row" }, gap: { xs: 2, md: 4 }, alignItems: "flex-start" }}>
        <Box sx={{ flex: 1, minWidth: 0, width: "100%" }}>
          {isLoading ? (
            [0, 1].map((i) => <Skeleton key={i} variant="rounded" height={90} sx={{ mb: "10px", borderRadius: "16px" }} />)
          ) : reviews.length === 0 ? (
            <Box sx={{ mb: "14px", fontSize: 14, color: colors.additionalTextColor }}>Ще немає відгуків</Box>
          ) : (
            reviews.map((review) => <ReviewCard key={review.id} review={review} />)
          )}
          {hasNextPage && (
            <Box
              component="button"
              type="button"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              sx={{
                mt: 1,
                p: 0,
                border: "none",
                background: "none",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: 14,
                fontWeight: 700,
                textDecoration: "underline",
                color: colors.mainTextColor,
              }}
            >
              {isFetchingNextPage ? "Завантажуємо..." : "Показати ще"}
            </Box>
          )}
        </Box>
        <Box sx={{ width: { xs: "100%", md: 360 }, flexShrink: 0 }}>
          <WriteButton onClick={write} />
        </Box>
      </Box>

      {writing && <ReviewDialog productId={productId} onClose={() => setWriting(false)} />}
    </Box>
  );
}

/** Outlined, as in the app. */
function WriteButton({ onClick }: { onClick: () => void }) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      sx={{
        width: "100%",
        height: 42,
        border: "1px solid #161616",
        borderRadius: "6px",
        backgroundColor: "#ffffff",
        color: colors.mainTextColor,
        cursor: "pointer",
        fontFamily: "inherit",
        fontSize: 14,
        fontWeight: 700,
        textTransform: "uppercase",
        transition: "background-color 200ms ease-in-out, color 200ms ease-in-out",
        "&:hover": { backgroundColor: "#161616", color: "#ffffff" },
        "&:focus-visible": { outline: `2px solid ${BORDER_COLOR}`, outlineOffset: 2 },
      }}
    >
      Написати відгук
    </Box>
  );
}
