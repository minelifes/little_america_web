import type { BonusInfo, CartItem } from "../api/types";

/** How many bonuses `price` UAH spent on the product gives, 0 when nothing should be shown. The server counts the
 * whole order at once, so an order can give a bit more than its products one by one. */
export function bonusesFor(info: BonusInfo | undefined, productId: number, price: number): number {
  return info?.excluded.includes(productId) ? 0 : bonusesOf(info, price);
}

/** What the whole order gives. A part of its discount falls on excluded products, the same as on the server. */
export function bonusesForOrder(info: BonusInfo | undefined, items: Pick<CartItem, "productId" | "sum" | "bonusPrice">[], discount = 0): number {
  const sold = items.filter((i) => i.bonusPrice === undefined);
  const all = sold.reduce((sum, i) => sum + i.sum, 0);
  const giving = sold.filter((i) => !info?.excluded.includes(i.productId)).reduce((sum, i) => sum + i.sum, 0);
  return all <= 0 ? 0 : bonusesOf(info, ((all - discount) * giving) / all);
}

function bonusesOf(info: BonusInfo | undefined, price: number): number {
  if (!info?.enabled || info.spentSum <= 0) return 0;
  // In kopecks: 0.1 + 0.2 must not lose a bonus.
  return Math.max(0, Math.floor((Math.round(price * 100) * info.coins) / (info.spentSum * 100) + 1e-9));
}

/** "2026-12-31" → "31.12.2026" */
export const dayText = (day: string): string => day.split("-").reverse().join(".");

/** Ukrainian plural: plural(5, "товар", "товари", "товарів"). */
function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  return mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? few : many;
}

/** 5 → "бонусів" */
export const bonusWord = (n: number): string => plural(n, "бонус", "бонуси", "бонусів");

/** 6 → "6 місяців" */
export const monthsText = (n: number): string => `${n} ${plural(n, "місяць", "місяці", "місяців")}`;

/** 1250 → "1 250" */
export const numberText = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00A0");

/** Under everything about bonuses, the same as in the app. */
export const BONUS_GRADIENT = "linear-gradient(#DB3A69, #BC2F5A)";
