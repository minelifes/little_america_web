import test from "node:test";
import assert from "node:assert/strict";
import { bonusesFor, dayText } from "../src/bonuses/bonuses.ts";

const info = { enabled: true, spentSum: 100, coins: 1, excluded: [7] };

test("bonuses are rounded down", () => {
  assert.equal(bonusesFor(info, 1, 99.99), 0);
  assert.equal(bonusesFor(info, 1, 100), 1);
  assert.equal(bonusesFor(info, 1, 299.99), 2);
  assert.equal(bonusesFor({ ...info, coins: 5 }, 1, 150), 7);
  assert.equal(bonusesFor({ ...info, spentSum: 1, coins: 1 }, 1, 0.1 + 0.2 + 0.7), 1);
});

test("no bonuses", () => {
  assert.equal(bonusesFor(info, 7, 500), 0);
  assert.equal(bonusesFor({ ...info, enabled: false }, 1, 500), 0);
  assert.equal(bonusesFor({ ...info, spentSum: 0 }, 1, 500), 0);
  assert.equal(bonusesFor(undefined, 1, 500), 0);
});

test("a day as people write it", () => assert.equal(dayText("2026-12-31"), "31.12.2026"));
