import test from "node:test";
import assert from "node:assert/strict";
import { bonusesFor, bonusesForOrder, bonusWord, dayText, monthsText } from "../src/bonuses/bonuses.ts";

const info = { enabled: true, spentSum: 100, coins: 1, excluded: [7] };

test("bonuses are rounded down", () => {
  assert.equal(bonusesFor(info, 1, 99.99), 0);
  assert.equal(bonusesFor(info, 1, 100), 1);
  assert.equal(bonusesFor(info, 1, 299.99), 2);
  assert.equal(bonusesFor({ ...info, coins: 5 }, 1, 150), 7);
  assert.equal(bonusesFor({ ...info, spentSum: 1, coins: 1 }, 1, 0.1 + 0.2 + 0.7), 1);
});

test("an order is counted from its whole sum", () => {
  const line = (productId, sum, bonusPrice) => ({ productId, sum, bonusPrice });
  assert.equal(bonusesForOrder(info, [line(1, 60), line(2, 60)]), 1);
  assert.equal(bonusesForOrder(info, [line(1, 490), line(3, 0, 20)]), 4);
  assert.equal(bonusesForOrder(info, [line(1, 500), line(7, 500)], 100), 4);
  assert.equal(bonusesForOrder(info, [line(7, 500)]), 0);
  assert.equal(bonusesForOrder(info, []), 0);
  assert.equal(bonusesForOrder({ ...info, enabled: false }, [line(1, 500)]), 0);
  assert.equal(bonusesForOrder(undefined, [line(1, 500)]), 0);
});

test("no bonuses", () => {
  assert.equal(bonusesFor(info, 7, 500), 0);
  assert.equal(bonusesFor({ ...info, enabled: false }, 1, 500), 0);
  assert.equal(bonusesFor({ ...info, spentSum: 0 }, 1, 500), 0);
  assert.equal(bonusesFor(undefined, 1, 500), 0);
});

test("a day as people write it", () => assert.equal(dayText("2026-12-31"), "31.12.2026"));

test("words after a number", () => {
  assert.deepEqual([1, 2, 5, 11, 12, 21, 104].map(bonusWord), ["бонус", "бонуси", "бонусів", "бонусів", "бонусів", "бонус", "бонуси"]);
  assert.deepEqual([1, 3, 6].map(monthsText), ["1 місяць", "3 місяці", "6 місяців"]);
});
