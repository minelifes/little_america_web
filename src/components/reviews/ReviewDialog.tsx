import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import CloseIcon from "@mui/icons-material/Close";
import StarRounded from "@mui/icons-material/StarRounded";
import StarOutlineRounded from "@mui/icons-material/StarOutlineRounded";
import ToProductButton from "../common/ToProductButton";
import TurnstileWidget from "../auth/TurnstileWidget";
import { STAR_COLOR } from "./RatingStars";
import { reviewApi } from "../../api/services";
import { useSubmitReview } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import { CAPTCHA_ACTION, MAX_REVIEW_TEXT } from "../../reviews/reviews";
import { REVIEW_TURNSTILE_SITE_KEY } from "../../api/constants";
import { colors } from "../../theme/theme";

const MODERATION_NOTE = "Відгук з’явиться після перевірки.";

/** The form of a logged-in customer, with what they wrote before. */
export default function ReviewDialog({ productId, onClose }: { productId: number; onClose: () => void }) {
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const needsCaptcha = !!REVIEW_TURNSTILE_SITE_KEY && !REVIEW_TURNSTILE_SITE_KEY.startsWith("PLACEHOLDER");
  const submit = useSubmitReview(productId);

  useEffect(() => {
    let alive = true;
    reviewApi
      .mine(productId)
      .then((mine) => {
        if (!alive || !mine) return;
        setRating(mine.rating);
        setText(mine.text);
      })
      // The form still opens: sending shows the reason if the server can't take it.
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [productId]);

  const send = async () => {
    setError(null);
    try {
      await submit.mutateAsync({ rating, text: text.trim(), captchaToken });
      setSent(true);
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося надіслати відгук. Спробуйте ще раз."));
      // Cloudflare accepts each token once.
      setCaptchaToken("");
      setAttempt((n) => n + 1);
    }
  };

  const shown = hover || rating;

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="review-title"
      slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
    >
      <IconButton aria-label="Закрити" onClick={onClose} sx={{ position: "absolute", right: 10, top: 10 }}>
        <CloseIcon />
      </IconButton>
      <Box sx={{ p: 3, pt: 5, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <Box id="review-title" component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 700 }}>
          {sent ? "Дякуємо!" : "Ваш відгук"}
        </Box>
        {sent ? (
          <>
            <Box sx={{ mt: 2, mb: 3, fontSize: 14, color: colors.additionalTextColor }}>{MODERATION_NOTE}</Box>
            <ToProductButton text="ЗАКРИТИ" icon={() => null} width="100%" onClick={onClose} />
          </>
        ) : loading ? (
          <CircularProgress sx={{ my: 6, color: colors.mainColor }} />
        ) : (
          <>
            <Box sx={{ mt: 1, display: "flex" }} role="radiogroup" aria-label="Оцінка" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((i) => (
                <IconButton
                  key={i}
                  role="radio"
                  aria-checked={i === rating}
                  aria-label={`Оцінка ${i} з 5`}
                  onClick={() => setRating(i)}
                  onMouseEnter={() => setHover(i)}
                  sx={{ p: "4px" }}
                >
                  {i <= shown ? (
                    <StarRounded sx={{ fontSize: 38, color: STAR_COLOR }} />
                  ) : (
                    <StarOutlineRounded sx={{ fontSize: 38, color: colors.additionalTextColor2 }} />
                  )}
                </IconButton>
              ))}
            </Box>
            <Box
              component="textarea"
              aria-label="Текст відгуку"
              value={text}
              maxLength={MAX_REVIEW_TEXT}
              rows={5}
              placeholder="Що сподобалося, а що ні? (необов'язково)"
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)}
              sx={{
                mt: 2,
                width: "100%",
                boxSizing: "border-box",
                p: "14px 18px",
                border: "none",
                outline: "none",
                resize: "vertical",
                borderRadius: "10px",
                backgroundColor: "rgba(0,0,0,0.03)",
                fontFamily: "inherit",
                fontSize: 14,
                lineHeight: 1.45,
              }}
            />
            <Box sx={{ alignSelf: "flex-end", mt: "4px", fontSize: 12, color: colors.additionalTextColor }}>
              {text.length}/{MAX_REVIEW_TEXT}
            </Box>
            <Box
              role={error ? "alert" : undefined}
              sx={{ mt: 1, fontSize: 12.5, color: error ? "#e53935" : colors.additionalTextColor }}
            >
              {error ?? MODERATION_NOTE}
            </Box>
            <Box sx={{ mt: 2, minHeight: needsCaptcha ? 65 : 0 }}>
              <TurnstileWidget
                siteKey={REVIEW_TURNSTILE_SITE_KEY}
                action={CAPTCHA_ACTION}
                attempt={attempt}
                onVerify={setCaptchaToken}
                onExpire={() => setCaptchaToken("")}
              />
            </Box>
            <Box sx={{ mt: 2, width: "100%" }}>
              <ToProductButton
                text={submit.isPending ? "НАДСИЛАЄМО..." : "НАДІСЛАТИ"}
                icon={() => null}
                width="100%"
                disabled={rating === 0 || submit.isPending || (needsCaptcha && !captchaToken)}
                onClick={send}
              />
            </Box>
          </>
        )}
      </Box>
    </Dialog>
  );
}
