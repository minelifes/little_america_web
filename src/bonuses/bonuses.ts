import type { BonusInfo } from "../api/types";

/** How many bonuses `price` UAH spent on the product gives, 0 when nothing should be shown. The server counts the
 * whole order at once, so an order can give a bit more than its products one by one. */
export function bonusesFor(info: BonusInfo | undefined, productId: number, price: number): number {
  if (!info?.enabled || info.spentSum <= 0 || info.excluded.includes(productId)) return 0;
  // In kopecks: 0.1 + 0.2 must not lose a bonus.
  return Math.max(0, Math.floor((Math.round(price * 100) * info.coins) / (info.spentSum * 100) + 1e-9));
}

/** "2026-12-31" → "31.12.2026" */
export const dayText = (day: string): string => day.split("-").reverse().join(".");
