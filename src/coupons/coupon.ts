import type { Coupon, CouponDiscount } from "../api/types";

/** "12,5" — kopecks only when there are any. */
const number = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");

/** "10%" or "100 грн". */
export const discountText = (d: CouponDiscount): string =>
  d.discountType === "PERCENT" ? `${number(d.discountValue)}%` : `${number(d.discountValue)} грн`;

/** A percent often leaves kopecks, and the customer pays them. */
export const moneyText = (value: number): string => value.toFixed(Math.abs(value - Math.round(value)) < 0.005 ? 0 : 2);

/** A sum never makes the order free, the server refuses it too. */
export const couponFits = (coupon: Coupon, subtotal: number): boolean =>
  subtotal > (coupon.discountType === "PERCENT" ? 0 : coupon.discountValue);

/** What the coupon takes off. The server counts it again on its own. */
export const couponDiscount = (coupon: Coupon, subtotal: number): number =>
  coupon.discountType === "PERCENT"
    ? Math.round(subtotal * coupon.discountValue) / 100
    : coupon.discountValue;

export interface CountedCoupon {
  coupon: Coupon;
  /** In UAH. */
  discount: number;
}

/** Each coupon takes its part of what is left after the ones before it, the same as on the server. The ones that don't
 * fit the cart any more are left out. */
export function countCoupons(coupons: Coupon[], subtotal: number): CountedCoupon[] {
  let left = subtotal;
  const counted: CountedCoupon[] = [];
  for (const coupon of coupons) {
    if (!couponFits(coupon, left)) continue;
    const discount = couponDiscount(coupon, left);
    counted.push({ coupon, discount });
    left = Math.round((left - discount) * 100) / 100;
  }
  return counted;
}

/** What an order or a receipt calls its discount. Several codes have commas between them, a discount of the store has
 * no code. */
export const orderCouponText = (coupon: CouponDiscount & { code: string }): string =>
  !coupon.code
    ? "Знижка"
    : coupon.code.includes(",")
      ? `Купони ${coupon.code}`
      : `Купон ${coupon.code} (${discountText(coupon)})`;

/** "03.02.2027" */
export function formatDay(iso: string): string {
  const date = new Date(iso);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getDate())}.${two(date.getMonth() + 1)}.${date.getFullYear()}`;
}
