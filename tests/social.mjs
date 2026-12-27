import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// A page where the scripts of Google and Apple load at once.
let offline = false;
const loaded = [];
globalThis.window = {};
globalThis.location = { origin: "http://localhost:8000" };
globalThis.document = {
  createElement: () => ({ remove() {} }),
  head: { appendChild(script) {
    loaded.push(script.src);
    queueMicrotask(() => offline ? script.onerror() : script.onload());
  } },
};
const social = await import("../src/auth/social.ts");

const initialized = [], drawn = [];
window.google = { accounts: { id: {
  initialize: options => initialized.push(options),
  renderButton: (_, options) => drawn.push(options),
} } };
const container = { replaceChildren() {} };

test("the button of Google comes back after its script did not load", async () => {
  offline = true;
  await assert.rejects(social.renderGoogleButton(container, "signin_with", 300, () => {}));
  offline = false;
  await social.renderGoogleButton(container, "signin_with", 300, () => {});
  assert.equal(loaded.length, 2);
  assert.equal(drawn[0].locale, "uk");
});

test("only the button on the screen gets the answer of Google", async () => {
  const answers = [];
  await social.renderGoogleButton(container, "signin_with", 300, () => assert.fail("an old screen"));
  await social.renderGoogleButton(container, "continue_with", 300, account => answers.push(account));
  assert.equal(initialized.length, 1);
  initialized[0].callback({ credential: "token" });
  assert.deepEqual(answers, [{ provider: "GOOGLE", token: "token" }]);
});

test("Apple gets the hash of the nonce and the server the nonce itself", async () => {
  let options;
  window.AppleID = { auth: {
    init: value => { options = value; },
    signIn: async () => ({ authorization: { id_token: "token" }, user: { name: { firstName: "Анна", lastName: "Коваль" } } }),
  } };
  const ready = await social.prepareApple();
  assert.deepEqual(await social.askApple(ready), { provider: "APPLE", token: "token", nonce: ready.nonce, name: "Анна", lastName: "Коваль" });
  assert.equal(options.nonce, createHash("sha256").update(ready.nonce).digest("hex"));
  assert.equal(options.usePopup, true);
  assert.notEqual((await social.prepareApple()).nonce, ready.nonce);
});

test("a closed window of Apple is not an error, and a real one is", async () => {
  const ready = await social.prepareApple();
  window.AppleID.auth.signIn = async () => { throw { error: "popup_closed_by_user" }; };
  assert.equal(await social.askApple(ready), null);
  window.AppleID.auth.signIn = async () => { throw { error: "invalid_client" }; };
  await assert.rejects(social.askApple(ready));
});

test("Apple is offered only on the domain it knows", () => {
  assert.equal(social.isAppleAvailable(), false);
  location.origin = "https://littleamerica.store";
  assert.equal(social.isAppleAvailable(), true);
});
