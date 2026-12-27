import type { Coupon, CouponDiscount } from "../api/types";

/** "12,5" — kopecks only when there are any. */
const number = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");

/** "10%" or "100 грн". */
export const discountText = (d: CouponDiscount): string =>
  d.discountType === "PERCENT" ? `${number(d.discountValue)}%` : `${number(d.discountValue)} грн`;

/** A sum never makes the order free, the server refuses it too. */
export const couponFits = (coupon: Coupon, subtotal: number): boolean =>
  subtotal > (coupon.discountType === "PERCENT" ? 0 : coupon.discountValue);

/** What the coupon takes off. The server counts it again on its own. */
export const couponDiscount = (coupon: Coupon, subtotal: number): number =>
  coupon.discountType === "PERCENT"
    ? Math.round(subtotal * coupon.discountValue) / 100
    : coupon.discountValue;

/** "03.02.2027" */
export function formatDay(iso: string): string {
  const date = new Date(iso);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}.${date.getFullYear()}`;
}
