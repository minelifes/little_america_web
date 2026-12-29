// "Обране" in the installed Chrome with a made-up server that keeps likes the way the real one does.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";

const vite = await createServer({ server: { port: 0 }, logLevel: "error" });
await vite.listen();
const browser = await chromium.launch({ channel: "chrome" });
test.after(() => Promise.all([browser.close(), vite.close()]));

const shots = process.env.LIKE_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const photos = process.env.WISH_PHOTOS;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const catalog = ["Пухнасті тапулі", "Velvet Petals", "Strawberry pound cake"].map((title, i) => ({
  id: i + 1, title, subTitle: "опис", price: 500, discount: i === 2 ? 50 : 0, image: photos ? `photos/${i + 1}.png` : "", isInStore: true, published: true,
}));

async function open(path, s, { signedIn = false, width = 1280, height = 900 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1 });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/littleamerica\.store\//, async (route) => {
    const request = route.request();
    const answer = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    if (url.pathname.startsWith("/photos/")) return route.fulfill({ path: `${photos}/${url.pathname.slice(8)}` });
    const api = url.pathname.replace("/api/v2", "");
    const method = request.method();
    if (api.startsWith("/liked")) {
      s.asked.push(`${method} ${api}`);
      if (s.broken) return answer({}, 500);
      const id = Number(api.split("/")[2]);
      if (api === "/liked/merge") s.likes = [...new Set([...request.postDataJSON().ids, ...s.likes])];
      if (method === "PUT") s.likes = [id, ...s.likes.filter((l) => l !== id)];
      if (method === "DELETE") s.likes = s.likes.filter((l) => l !== id);
      const ids = [...s.likes];
      if (id) await new Promise((done) => setTimeout(done, 600));
      return answer({ ids });
    }
    if (api === "/product/optimized/byIds") return answer(catalog.filter((p) => request.postDataJSON().ids.includes(p.id)));
    if (api.includes("/optimized/filter")) return answer({ content: catalog, total: 3 });
    const product = api.match(/^\/product\/(\d+)$/);
    if (product) return answer({ ...catalog[product[1] - 1], content: "", smells: [], images: [], category: { id: 1, name: "Все" } });
    if (api === "/wishlists") return answer({ mine: [], friends: [] });
    if (["/category", "/brands/", "/news/list"].includes(api)) return answer([]);
    return answer({}, 404);
  });
  if (signedIn) await signIn(context);
  await page.goto(`${vite.resolvedUrls.local[0].replace(/\/$/, "")}${path}`);
  return { page, errors };
}
const signIn = (context) =>
  context.addInitScript(() => {
    const token = JSON.stringify({ token: "t", expire: Date.now() + 86_400_000 });
    for (const key of ["v3.UserTokenData", "v3.TokenData"]) localStorage.setItem(key, token);
  });
const store = (likes = []) => ({ likes, asked: [], broken: false });
const add = (page) => page.locator("main").getByRole("button", { name: "Додати в обране" });
const remove = (page) => page.locator("main").getByRole("button", { name: "Прибрати з обраного" });
const shot = async (page, name) => {
  if (!shots) return;
  await page.mouse.move(0, 0);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${shots}/${name}.png` });
};
const noSideScroll = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing is wider than the screen");
const until = async (check, what) => {
  for (let i = 0; i < 50; i++) {
    if (await check()) return;
    await new Promise((done) => setTimeout(done, 100));
  }
  assert.fail(what);
};

test("likes of a guest stay in the browser and join the account", async () => {
  const s = store([1]);
  const { page, errors } = await open("/products", s);
  await add(page).nth(1).click();
  await add(page).nth(1).click();
  await until(async () => (await remove(page).count()) === 2, "two hearts");
  await shot(page, "web-products");
  await page.getByTitle("Обране", { exact: true }).click();
  await page.getByText("Strawberry pound cake").waitFor();
  await page.reload();
  await page.getByText("Strawberry pound cake").waitFor();
  assert.equal(await remove(page).count(), 2);
  await page.getByText("автоматично синхронізуватиметься на всіх ваших пристроях", { exact: false }).waitFor();
  await shot(page, "web-likes-guest");
  assert.deepEqual(s.asked, [], "the server knows nothing of a guest");

  await signIn(page.context());
  await page.reload();
  await page.getByText("Пухнасті тапулі").waitFor();
  assert.deepEqual(s.likes, [3, 2, 1]);
  assert.equal(await page.evaluate(() => localStorage.getItem("v3.Likes")), "[]", "after signing out nothing is left here");
  assert.equal(await page.getByText("автоматично синхронізуватиметься", { exact: false }).count(), 0);
  await page.reload();
  await page.getByText("Пухнасті тапулі").waitFor();
  assert.equal(s.asked.filter((a) => a === "POST /liked/merge").length, 1);
  assert.deepEqual(errors, []);
});

test("a guest on a phone is offered an account", async () => {
  const { page, errors } = await open("/likes", store(), { width: 320, height: 800 });
  await page.getByText("автоматично синхронізуватиметься на всіх ваших пристроях", { exact: false }).waitFor();
  await noSideScroll(page);
  await shot(page, "web-likes-guest-320");
  await page.getByText("СТВОРИТИ АКАУНТ", { exact: true }).click();
  await page.getByRole("textbox").first().waitFor();
  await shot(page, "web-register-320");
  assert.deepEqual(errors, []);
});

test("quick taps all reach the account, and hearts don't blink", async () => {
  const s = store([1]);
  const { page, errors } = await open("/products", s, { signedIn: true });
  await remove(page).waitFor();
  await add(page).first().click();
  await page.waitForTimeout(100);
  await add(page).first().click();
  await page.waitForTimeout(100);
  assert.equal(await remove(page).count(), 3, "at once, before the answers");
  await remove(page).first().click();
  for (let i = 0; i < 25; i++) {
    await page.waitForTimeout(100);
    assert.equal(await remove(page).count(), 2);
  }
  assert.deepEqual(s.likes, [3, 2]);
  assert.deepEqual(s.asked.slice(-3), ["PUT /liked/2", "PUT /liked/3", "DELETE /liked/1"]);
  assert.deepEqual(errors, []);
});

test("a heart that wasn't saved goes back", async () => {
  const s = store([1]);
  const { page } = await open("/product/2", s, { signedIn: true });
  await until(() => s.asked.length > 0, "likes are asked");
  await page.waitForTimeout(300);
  s.broken = true;
  await add(page).click();
  await until(() => s.asked.includes("PUT /liked/2"), "sent");
  s.broken = false;
  await until(async () => (await add(page).count()) === 1 && (await remove(page).count()) === 0, "back");
  await shot(page, "web-product");
});

for (const width of [320, 375, 1280])
  test(`the page of likes, ${width}`, async () => {
    const s = store([3, 99, 1]);
    const { page, errors } = await open("/likes", s, { signedIn: true, width, height: width < 800 ? 800 : 900 });
    await page.getByText("Strawberry pound cake").waitFor();
    await page.getByText("Обране (3)").waitFor();
    await page.getByText("Цей товар більше не продається").waitFor();
    await noSideScroll(page);
    await shot(page, `web-likes-${width}`);
    await remove(page).nth(1).click();
    await remove(page).nth(1).click();
    await page.getByText("Обране (1)").waitFor();
    assert.equal(await page.getByText("Strawberry pound cake").count(), 1);
    await remove(page).click();
    await page.getByText("Зберігайте товари, які вам подобаються", { exact: false }).waitFor();
    await shot(page, `web-likes-empty-${width}`);
    await until(() => s.likes.length === 0, "all are gone");
    if (width < 800) {
      await page.getByRole("button", { name: "menu" }).click();
      await page.getByText("Обране", { exact: true }).last().waitFor();
      await shot(page, `web-menu-${width}`);
    }
    await page.goto(page.url().replace("/likes", "/product/3"));
    await add(page).first().waitFor();
    await noSideScroll(page);
    await shot(page, `web-product-${width}`);
    assert.deepEqual(errors, []);
  });

test("the header has the heart only, and \"Бажанки\" are the second tab", async () => {
  const { page, errors } = await open("/likes", store([1]), { signedIn: true, width: 1060 });
  const heart = await page.getByTitle("Обране", { exact: true }).boundingBox();
  const contacts = await page.getByText("КОНТАКТИ", { exact: true }).first().boundingBox();
  assert.ok(contacts.x + contacts.width < heart.x, "the menu doesn't run into the icons");
  await noSideScroll(page);
  assert.equal(await page.getByTitle("Бажанки", { exact: true }).count(), 0);
  const tab = (name) => page.getByRole("navigation", { name: "Обране та бажанки" }).getByRole("link", { name });
  await tab("Бажанки").click();
  await page.getByText("Мої бажанки").waitFor();
  assert.equal(await tab("Бажанки").getAttribute("aria-current"), "page");
  await shot(page, "web-tab-wishlists");
  await tab("Обране").click();
  await page.getByText("Пухнасті тапулі").waitFor();
  await shot(page, "web-tab-likes");
  assert.deepEqual(errors, []);
});

test("a server that doesn't answer", async () => {
  const s = { ...store([1]), broken: true };
  const { page } = await open("/likes", s, { signedIn: true });
  await page.getByText("Не вдалося завантажити обране.").waitFor();
  s.broken = false;
  await page.getByText("СПРОБУВАТИ ЩЕ").click();
  await page.getByText("Пухнасті тапулі").waitFor();
});
