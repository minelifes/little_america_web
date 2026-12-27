import type { ProductRating } from "../api/types";

/** Score of a product nobody has rated yet, as the server gives it. */
export const NO_RATING = 5;
export const MAX_REVIEW_TEXT = 2000;
/** The server checks that the captcha token comes from the review form. */
export const CAPTCHA_ACTION = "review";
/** The server answers at most this many scores at once. */
export const MAX_RATINGS = 100;

export const noRating = (productId: number): ProductRating => ({ productId, rating: NO_RATING, total: 0 });

/** "4.9" */
export const scoreText = (rating: number): string => rating.toFixed(1);

/** 1 відгук, 2 відгуки, 5 відгуків */
export function reviewsWord(count: number): string {
  const n = Math.abs(count) % 100;
  const last = n % 10;
  if (n >= 11 && n <= 14) return "відгуків";
  if (last === 1) return "відгук";
  if (last >= 2 && last <= 4) return "відгуки";
  return "відгуків";
}

/** "2026-12-18T10:15:00Z" → "18.12.2026" in the customer's time zone. */
export function reviewDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}.${date.getFullYear()}`;
}

/**
 * Collects the product ids that cards ask for during one moment and loads their
 * scores with as few requests as possible. A score that can't be loaded is 5.0,
 * so nothing disappears from the cards.
 */
export function ratingBatcher(load: (ids: number[]) => Promise<ProductRating[]>, wait = 10) {
  let waiting = new Map<number, ((rating: ProductRating) => void)[]>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = async () => {
    const batch = waiting;
    waiting = new Map();
    timer = undefined;
    const ids = [...batch.keys()];
    for (let i = 0; i < ids.length; i += MAX_RATINGS) {
      const slice = ids.slice(i, i + MAX_RATINGS);
      let found: ProductRating[] = [];
      try {
        found = await load(slice);
      } catch {
        // The server may not have reviews yet, the cards show 5.0.
      }
      const byId = new Map(found.map((r) => [r.productId, r]));
      for (const id of slice) {
        const rating = byId.get(id) ?? noRating(id);
        for (const resolve of batch.get(id) ?? []) resolve(rating);
      }
    }
  };

  return (productId: number): Promise<ProductRating> =>
    new Promise((resolve) => {
      waiting.set(productId, [...(waiting.get(productId) ?? []), resolve]);
      timer ??= setTimeout(flush, wait);
    });
}
