import test from "node:test";
import assert from "node:assert/strict";
import { coverWith, forgetSale, guestSales, isEmail, parseSum, rememberSale, sumSize, usableGifts } from "../src/certificates/certificate.ts";

const c = (number, sum) => ({ number, sum });

test("certificates cover an order one after another", () => {
  assert.deepEqual(coverWith([], 1405), { covered: 0, toPay: 1405, lost: 0, extra: [] });
  assert.deepEqual(coverWith([c("A", 1000)], 1405.5), { covered: 1000, toPay: 405.5, lost: 0, extra: [] });
  assert.deepEqual(coverWith([c("A", 1000), c("B", 300)], 1405), { covered: 1300, toPay: 105, lost: 0, extra: [] });
});

test("the rest of a certificate is lost, and one that is not needed is kept", () => {
  assert.deepEqual(coverWith([c("A", 1000)], 880), { covered: 880, toPay: 0, lost: 120, extra: [] });
  assert.deepEqual(coverWith([c("A", 500), c("B", 500), c("C", 300)], 880), { covered: 880, toPay: 0, lost: 120, extra: ["C"] });
  assert.deepEqual(coverWith([c("A", 500)], 0), { covered: 0, toPay: 0, lost: 0, extra: ["A"] });
  assert.equal(coverWith([c("A", 100)], 299.75).toPay, 199.75);
});

test("a typed sum is a whole number", () => {
  assert.equal(parseSum("1 250 грн"), 1250);
  assert.equal(parseSum("-50"), 50);
  assert.equal(parseSum("abc"), 0);
  assert.equal(parseSum("123456789"), 1234567);
});

test("an email is checked", () => {
  assert.ok(isEmail(" maria@example.com "));
  for (const wrong of ["", "maria", "maria@example", "a b@example.com"]) assert.equal(isEmail(wrong), false);
});

test("purchases of a guest are remembered until they are saved in an account", () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  assert.deepEqual(guestSales(), []);
  rememberSale("a");
  rememberSale("b");
  rememberSale("a");
  assert.deepEqual(guestSales(), ["b", "a"]);
  forgetSale("b");
  assert.deepEqual(guestSales(), ["a"]);
  forgetSale("a");
  assert.equal(store.size, 0);
  store.set("CertificateSales", "{broken");
  assert.deepEqual(guestSales(), []);
});

test("only gifts that work and are not in the order yet are offered", () => {
  const gift = (number, more = {}) => ({ ...c(number, 500), from: "Олег Бойко", used: false, blocked: false, ...more });
  const all = [gift("A"), gift("B", { used: true }), gift("C", { blocked: true }), gift("D")];
  assert.deepEqual(usableGifts(all, []).map((g) => g.number), ["A", "D"]);
  assert.deepEqual(usableGifts(all, [c("A", 500)]).map((g) => g.number), ["D"]);
  assert.deepEqual(usableGifts([], [c("A", 500)]), []);
});

test("a long sum is written smaller", () => {
  assert.equal(sumSize(1), 9.1);
  assert.equal(sumSize(500), 9.1);
  assert.ok(sumSize(1000) > 8.8);
  assert.ok(sumSize(100000) < 7.5 && sumSize(9999999) < sumSize(100000));
});
