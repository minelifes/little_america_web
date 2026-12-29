import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { AxiosError } from "axios";

function storage() {
  const map = new Map();
  return {
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  };
}
Object.defineProperty(globalThis, "localStorage", { value: storage() });
Object.defineProperty(globalThis, "sessionStorage", { value: storage() });
globalThis.window = new EventTarget();
localStorage.setItem("UserTokenData", JSON.stringify({ token: "legacy", expire: Date.now()+60000 }));
const auth = await import("../src/api/auth.ts");

test("upgrade requires a tenant login and concurrent guest requests share one token", async () => {
  assert.equal(auth.hasValidUserToken(), false);
  assert.equal(localStorage.getItem("UserTokenData"), null);
  let calls = 0;
  const client = { async post(path) {
    calls++;
    assert.equal(path, "/api/v3/auth/website");
    return { data: { token: "guest", expire: Date.now()+60000 } };
  }};
  assert.deepEqual(await Promise.all([auth.getValidToken(client), auth.getValidToken(client)]), ["guest","guest"]);
  assert.equal(calls, 1);
});

test("web renewal uses the cookie and preserves session-only choice", async () => {
  auth.setUserToken({ token: "old", expire: 1, refreshExpire: Date.now()+60000 }, false);
  let calls = 0;
  const client = { async post(path, body) {
    calls++;
    assert.equal(path, "/api/v3/session/refresh");
    assert.deepEqual(body, {});
    return { data: { token: "new", expire: Date.now()+60000 } };
  }};
  assert.deepEqual(await Promise.all([auth.getValidToken(client), auth.getValidToken(client)]), ["new","new"]);
  assert.equal(calls, 1);
  assert.equal(localStorage.getItem("v3.UserTokenData"), null);
  assert.equal(JSON.parse(sessionStorage.getItem("v3.UserTokenData")).token, "new");
  auth.clearUserToken();
  assert.equal(auth.hasValidUserToken(), false);
});

// client.ts imports its neighbours without an extension, as Vite expects.
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.{1,2}\/[\w/]+$/.test(specifier) ? `${specifier}.ts` : specifier, context),
});
const { httpClient } = await import("../src/api/client.ts");
const { apiErrorText } = await import("../src/api/errors.ts");
const tokens = await import("../src/api/auth.ts");

/** `answer` returns [status, body] for a request. */
function server(answer) {
  const requests = [];
  httpClient.defaults.adapter = async (config) => {
    const request = {
      path: config.url,
      method: config.method,
      token: String(config.headers.get("Authorization") ?? "").replace("Bearer ", ""),
      mode: config.headers.get("X-Session-Mode"),
      data: config.data,
    };
    requests.push(request);
    const [status, data] = answer(request);
    const response = { status, data, headers: {}, config, statusText: "" };
    if (status < 400) return response;
    throw new AxiosError("failed", undefined, config, null, response);
  };
  return requests;
}
const later = () => Date.now() + 3_600_000;
const renewed = [200, { token: "fresh", expire: later(), refreshExpire: later() }];

test("a refused customer token is renewed once and the write repeated as the same customer", async () => {
  tokens.setUserToken({ token: "refused", expire: later(), refreshExpire: later() });
  const requests = server(({ path, token }) =>
    path === "/api/v3/session/refresh" ? renewed : token === "fresh" ? [200, "ok"] : [401, {}]);
  const [saved] = await Promise.all([
    httpClient.post("/api/v2/order/web/save", { sum: 5 }),
    httpClient.get("/api/v2/order/web/list"),
  ]);
  assert.equal(saved.data, "ok");
  assert.equal(requests.filter(r => r.path === "/api/v3/session/refresh").length, 1);
  assert.deepEqual(requests.filter(r => r.method === "post" && r.path.endsWith("save")).map(r => [r.token, r.data]),
    [["refused", '{"sum":5}'], ["fresh", '{"sum":5}']]);
});

test("an ended session never turns a customer order into a guest order", async () => {
  tokens.setUserToken({ token: "refused", expire: later(), refreshExpire: later() });
  let ended = 0;
  window.addEventListener(tokens.SESSION_ENDED, () => ended++, { once: true });
  const requests = server(() => [401, {}]);
  await assert.rejects(httpClient.post("/api/v2/order/web/save", {}));
  assert.equal(requests.filter(r => r.path.endsWith("save")).length, 1);
  assert.equal(ended, 1);
  assert.equal(tokens.hasValidUserToken(), false);
});

test("a refused guest token is replaced, and a second refusal does not loop", async () => {
  let guests = 0;
  const answer = ok => ({ path, token }) =>
    path === "/api/v3/auth/website" ? [200, { token: `guest${++guests}`, expire: later() }] : ok(token) ? [200, "ok"] : [401, {}];
  localStorage.setItem("v3.TokenData", JSON.stringify({ token: "stale", expire: later() }));
  server(answer(token => token !== "stale"));
  assert.equal((await httpClient.post("/api/v2/product/optimized/byIds", { ids: [1] })).data, "ok");
  assert.equal(guests, 1);
  const requests = server(answer(() => false));
  await assert.rejects(httpClient.get("/api/v2/category"));
  assert.equal(requests.filter(r => r.path === "/api/v2/category").length, 2);
});

test("a wrong password is not treated as an ended session", async () => {
  const requests = server(() => [404, { ua: "Не знайдено" }]);
  await assert.rejects(httpClient.post("/api/v3/client-auth/login-by-phone", {}), (error) => {
    assert.equal(apiErrorText(error, "fallback"), "Не знайдено");
    return true;
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].token, "");
  assert.equal(requests[0].mode, "browser");
});

test("signing in with Google needs no session, and linking sends the one of the customer", async () => {
  const { authUserApi } = await import("../src/api/services.ts");
  const account = { provider: "APPLE", token: "t", nonce: "n", name: "Анна" };
  tokens.setUserToken({ token: "customer", expire: later() });
  const details = { needsPhone: true, name: "Анна", lastName: "", email: "" };
  let requests = server(({ data }) => JSON.parse(data).phone ? [200, { token: "new" }] : [202, details]);
  assert.deepEqual(await authUserApi.social(account, {}), { details });
  assert.deepEqual(await authUserApi.social(account, { phone: "+380501234567" }), { token: { token: "new" } });
  assert.deepEqual(requests.map(r => r.token), ["", ""]);
  assert.equal(requests[0].mode, "browser");
  assert.equal(JSON.parse(requests[1].data).name, "Анна");

  requests = server(() => [204, ""]);
  await authUserApi.link(account);
  await authUserApi.unlink("GOOGLE");
  assert.deepEqual(requests.map(r => r.path), ["/api/v3/client-auth/link", "/api/v3/client-auth/unlink"]);
  assert.ok(requests.every(r => r.token.endsWith("customer")));
  assert.deepEqual(requests.map(r => JSON.parse(r.data)), [{ provider: "APPLE", token: "t", nonce: "n" }, { provider: "GOOGLE" }]);
});

test("error texts come from both server shapes, and server faults stay generic", () => {
  const error = (status, data) => new AxiosError("x", undefined, {}, null, { status, data });
  assert.equal(apiErrorText(error(429, { message: { ua: "Забагато" } }), "f"), "Забагато");
  assert.equal(apiErrorText(error(500, { ua: "SQL" }), "f"), "f");
  assert.equal(apiErrorText(error(400, ""), "f"), "f");
  assert.equal(apiErrorText(new Error("offline"), "f"), "f");
});
