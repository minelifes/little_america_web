import test from "node:test";
import assert from "node:assert/strict";
import {
  addressChoice, addressForm, addressRequest, isBranchClosed, placeText, recipientText, savesAddress,
} from "../src/order/addresses.ts";

const npCity = { id: "r", npRef: "r", npDeliveryCity: "d", title: "Луцьк", titleRu: "", area: "" };
const npWarehouse = { id: "w", ref: "w", title: "Відділення 1", titleRu: "", shortAddress: "", shortAddressRu: "", typeOfWarehouse: "", siteKey: "" };
const home = { id: "1", title: "Дім", deliveryService: 1, npCity, npWarehouse, main: true };
const mother = {
  id: "2", deliveryService: 2, ukrpostIndex: "43000", ukrpostArea: "Волинська", ukrpostDistrict: "", ukrpostCity: "Луцьк",
  name: "Ольга", lastname: "Бондар", phone: "0930000032", main: false,
};

test("an address is shown in one line", () => {
  assert.equal(placeText(home), "Нова Пошта, Луцьк, Відділення 1");
  assert.equal(placeText(mother), "Укрпошта, 43000, Волинська, Луцьк");
  assert.equal(recipientText(home), null);
  assert.equal(recipientText(mother), "Бондар Ольга 0930000032");
});

test("a branch is closed only when a loaded list has no such branch", () => {
  assert.equal(isBranchClosed(home, undefined), false);
  assert.equal(isBranchClosed(home, []), false);
  assert.equal(isBranchClosed(home, [npWarehouse]), false);
  assert.equal(isBranchClosed(home, [{ ...npWarehouse, ref: "w2" }]), true);
  assert.equal(isBranchClosed(mother, [npWarehouse]), false);
  assert.equal(isBranchClosed(undefined, [npWarehouse]), false);
});

test("the checkbox is ticked only for the first address", () => {
  assert.equal(savesAddress(null, []), true);
  assert.equal(savesAddress(null, [home]), false);
  assert.equal(savesAddress(null, undefined), false);
  assert.equal(savesAddress(true, [home]), true);
  assert.equal(savesAddress(false, []), false);
});

test("the checkout tells what to do with the address", () => {
  const typed = { addressId: null, saveAddress: null, addressTitle: " Дім " };
  assert.deepEqual(addressChoice({ ...typed, addressId: "1" }, [home]), { addressId: "1", saveAddress: false });
  assert.deepEqual(addressChoice(typed, []), { saveAddress: true, addressTitle: "Дім" });
  assert.deepEqual(addressChoice(typed, [home]), { saveAddress: false });
  assert.deepEqual(addressChoice(typed, undefined), {});
  assert.deepEqual(addressChoice({ ...typed, saveAddress: true }, undefined), { saveAddress: true, addressTitle: "Дім" });
});

test("the form sends only what its delivery needs", () => {
  assert.deepEqual(addressRequest(addressForm(home)), { title: "Дім", deliveryService: 1, main: true, npCity, npWarehouse });
  const form = addressForm(mother);
  assert.equal(form.phone, "930000032");
  const { id: _, ...expected } = mother;
  assert.deepEqual(addressRequest({ ...form, npCity, npWarehouse }), { ...expected, title: "", phone: "+380930000032" });
  assert.equal(addressRequest({ ...form, forOther: false }).phone, undefined);
});
