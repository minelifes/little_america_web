import test from "node:test";
import assert from "node:assert/strict";
import { countCoupons, couponDiscount, couponFits, discountText, orderCouponText } from "../src/coupons/coupon.ts";
import { code128 } from "../src/coupons/code128.ts";

const amount = { discountType: "AMOUNT", discountValue: 100 };
const percent = { discountType: "PERCENT", discountValue: 12.5 };

test("a coupon takes off its percent or sum, but never everything", () => {
  assert.equal(couponDiscount(percent, 399.8), 49.98);
  assert.equal(couponDiscount(amount, 399.8), 100);
  assert.equal(couponFits(amount, 100), false);
  assert.equal(couponFits(amount, 100.5), true);
  assert.equal(couponFits(percent, 1), true);
  assert.equal(discountText(percent), "12,5%");
  assert.equal(discountText(amount), "100 грн");
});

test("several coupons count one after another", () => {
  const coupon = (code, discountType, discountValue) => ({ code, discountType, discountValue });
  const sums = (coupons, subtotal) => countCoupons(coupons, subtotal).map((c) => [c.coupon.code, c.discount]);
  const [a, b, c] = [coupon("LA100", "AMOUNT", 100), coupon("LOVE10", "PERCENT", 10), coupon("MINUS50", "AMOUNT", 50)];
  assert.deepEqual(sums([a, b], 1000), [["LA100", 100], ["LOVE10", 90]]);
  assert.deepEqual(sums([b, a], 1000), [["LOVE10", 100], ["LA100", 100]]);
  assert.deepEqual(sums([b, b], 333.33), [["LOVE10", 33.33], ["LOVE10", 30]]);
  // The cart became smaller: the ones that still fit stay.
  assert.deepEqual(sums([a, c], 90), [["MINUS50", 50]]);
  assert.deepEqual(sums([a, b], 0), []);
});

test("an order names its coupons, a discount of the store has no code", () => {
  assert.equal(orderCouponText({ code: "LOVE10", ...percent }), "Купон LOVE10 (12,5%)");
  assert.equal(orderCouponText({ code: "LA100, LOVE10", ...amount }), "Купони LA100, LOVE10");
  assert.equal(orderCouponText({ code: "", ...amount }), "Знижка");
});

test("the barcode is Code 128 B", () => {
  // Made with the barcode library of the Flutter app.
  const expected = {
    LA100: "110100100001000110111010100011000100111001101001110110010011101100101111011101100011101011",
    LOVE10: "11010010000100011011101000111011011101011000100011010001001110011010011101100101100111001100011101011",
  };
  for (const [code, modules] of Object.entries(expected)) {
    const { bars, width } = code128(code);
    const row = Array(width).fill("0");
    for (const [x, w] of bars) row.fill("1", x, x + w);
    assert.equal(row.join(""), modules);
  }
});
