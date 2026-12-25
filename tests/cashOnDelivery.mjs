import test from "node:test";
import assert from "node:assert/strict";
import {
  canPayOnReceipt,
  isCashOnDelivery,
  NOVA_POST_ID,
  paymentFor,
  SELF_PICKUP_ID,
  UKR_POST_ID,
} from "../src/order/deliveryMethods.ts";

test("Nova Poshta and pickup keep the chosen payment, Ukrposhta is only online", () => {
  for (const id of [null, NOVA_POST_ID, SELF_PICKUP_ID]) {
    assert.equal(canPayOnReceipt(id), true);
    assert.equal(paymentFor(id, "ON_RECEIPT"), "ON_RECEIPT");
    assert.equal(paymentFor(id, "ONLINE"), "ONLINE");
  }
  assert.equal(canPayOnReceipt(UKR_POST_ID), false);
  assert.equal(paymentFor(UKR_POST_ID, "ON_RECEIPT"), "ONLINE");
});

test("only a Nova Poshta parcel paid on receipt is cash on delivery", () => {
  assert.equal(isCashOnDelivery(NOVA_POST_ID, "ON_RECEIPT"), true);
  assert.equal(isCashOnDelivery(NOVA_POST_ID, "ONLINE"), false);
  assert.equal(isCashOnDelivery(SELF_PICKUP_ID, "ON_RECEIPT"), false);
  assert.equal(isCashOnDelivery(null, "ON_RECEIPT"), false);
});
