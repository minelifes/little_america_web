import test from "node:test";
import assert from "node:assert/strict";
import { bankPage, canPay, nextCheck, PAYMENT_STATES, waitingText } from "../src/order/payment.ts";

test("only an unpaid or failed order can be paid", () => {
  assert.deepEqual(Object.keys(PAYMENT_STATES).filter(canPay), ["UNPAID", "FAILED"]);
  assert.equal(canPay(undefined), false);
});

test("the page asks quickly, then slowly, then stops", () => {
  for (const state of ["UNPAID", "PROCESSING"]) {
    assert.equal(nextCheck(state, 1), 3000);
    assert.equal(nextCheck(state, 40), 15000);
    assert.equal(nextCheck(state, 160), false);
  }
  for (const state of ["PAID", "FAILED", "REFUNDED", "CANCELLED"]) assert.equal(nextCheck(state, 1), false);
});

test("the waiting animation lasts only while the page is asking", () => {
  assert.equal(waitingText("UNPAID", 1, false), "Чекаємо на оплату…");
  assert.equal(waitingText("PROCESSING", 1, false), "Чекаємо на відповідь банку…");
  assert.equal(waitingText("UNPAID", 160, false), null);
  assert.equal(waitingText("UNPAID", 1, true), null);
  for (const state of [undefined, "PAID", "FAILED", "REFUNDED", "CANCELLED"]) assert.equal(waitingText(state, 1, false), null);
});

test("the browser is sent only to an https page", () => {
  const payment = { orderId: "1", orderNumber: 1, state: "UNPAID", sum: 1 };
  assert.equal(bankPage({ ...payment, pageUrl: "https://pay.mbnk.biz/1" }), "https://pay.mbnk.biz/1");
  assert.equal(bankPage({ ...payment, pageUrl: "javascript:alert(1)" }), null);
  assert.equal(bankPage({ ...payment, state: "PAID" }), null);
});
