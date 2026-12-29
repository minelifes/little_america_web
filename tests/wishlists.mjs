// "Бажанки" in the installed Chrome with a made-up server that keeps lists the way the real one does.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
import { canBuyWish, countdown, dayCount, daysLeft, dayText, eventText, firstEmoji, joinWishes, wishAbout, wishCount, wishPrice } from "../src/wishlists/wishlists.ts";

const now = new Date(2026, 11, 28, 23, 30);

test("words, days and emoji", () => {
  assert.deepEqual([1, 2, 5, 11, 21, 22, 112].map(wishCount), ["1 бажання", "2 бажання", "5 бажань", "11 бажань", "21 бажання", "22 бажання", "112 бажань"]);
  assert.deepEqual([1, 3, 48, 12, 21].map(dayCount), ["1 день", "3 дні", "48 днів", "12 днів", "21 день"]);
  assert.equal(daysLeft("2027-02-14", now), 48);
  assert.equal(daysLeft("2027-07-01", now), 185, "through the clock change");
  assert.deepEqual(["2026-12-28", "2026-12-29", "2026-12-31", "2026-12-27"].map((d) => countdown(d, now)), ["Сьогодні", "Завтра", "3 дні", null]);
  assert.equal(dayText("2027-02-14"), "14 лютого");
  assert.equal(eventText("2027-02-14", true, now), "14 лютого 2027 · ще 48 днів");
  assert.equal(eventText("2026-12-27", false, now), "27 грудня · вже минуло");
  assert.deepEqual(["", "abc", "для 👨‍👩‍👧 дім", "🇺🇦", "5", "❤️"].map(firstEmoji), [null, null, "👨‍👩‍👧", "🇺🇦", null, "❤️"]);
});

test("a wish and its place in the cart", () => {
  assert.equal(wishPrice({ product: { price: 200, discount: 25 } }), 150);
  assert.equal(wishPrice({ certificateSum: 700 }), 700);
  assert.equal(wishAbout({ anySmell: true, product: { subTitle: "x" } }), "будь-який варіант");
  assert.deepEqual(joinWishes([{ shareId: "a", itemId: 1 }], [{ shareId: "a", itemId: 1 }, { shareId: "b", itemId: 1 }]), [{ shareId: "a", itemId: 1 }, { shareId: "b", itemId: 1 }]);
});

const vite = await createServer({ server: { port: 0 }, logLevel: "error" });
await vite.listen();
const browser = await chromium.launch({ channel: "chrome" });
test.after(() => Promise.all([browser.close(), vite.close()]));

const shots = process.env.WISH_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
// Photos only for the screenshots: WISH_PHOTOS is a folder with 1.png, 2.png and 3.png.
const photos = process.env.WISH_PHOTOS;
const photo = (id) => (photos ? `photos/${id}.png` : "");
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const later = (days) => {
  const d = new Date(Date.now() + days * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const catalog = {
  1: { id: 1, title: "Пухнасті тапулі", subTitle: "бежеві", price: 575, discount: 0, smells: [{ id: 37, title: "37" }, { id: 39, title: "39" }] },
  2: { id: 2, title: "Velvet Petals", subTitle: "Мигдальна глазур та сандал", price: 550, discount: 0, smells: [] },
  3: { id: 3, title: "Strawberry pound cake", subTitle: "Полуниця та взбиті вершки", price: 1060, discount: 50, smells: [] },
};

function store() {
  let next = 100;
  const wish = (productId, more = {}) => ({ id: next++, productId, anySmell: false, wanted: false, removed: false, product: { ...catalog[productId], image: photo(productId), isInStore: true, available: true }, ...more });
  const s = {
    lists: [
      { id: "bd", title: "День народження", icon: "🎂", eventDate: later(48), shareId: "k7Qm2xVaPz", marksOn: true, items: [
        wish(1, { smellId: 39, smell: "39", wanted: true, note: "саме бежеві, не білі" }), wish(2), wish(3), { id: next++, certificateSum: 1000, anySmell: false, wanted: false, removed: false }] },
      { id: "home", title: "Для дому", icon: "🏡", marksOn: true, items: [wish(3)] },
    ],
    friends: [{ id: "f", title: "Випускний", icon: "🎓", eventDate: later(12), shareId: "friendLink", marksOn: true, owner: "Марія", items: [wish(2)] }],
    marks: {}, orders: [], sales: [], asked: [], saved: false,
  };
  s.marks[s.lists[0].items[0].id] = { name: "Марія", key: "other" };
  s.wish = wish;
  return s;
}

async function open(path, s, { signedIn = true, width = 1280, height = 1000 } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1 });
  page.setDefaultTimeout(10_000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route(/littleamerica\.store\//, (route) => {
    const request = route.request();
    const answer = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    if (url.pathname.startsWith("/photos/")) return route.fulfill({ path: `${photos}/${url.pathname.slice(8)}` });
    const api = url.pathname.replace("/api/v2", "");
    const method = request.method();
    const body = () => request.postDataJSON();
    const mine = () => answer({ mine: signedIn === "friend" ? [] : s.lists, friends: s.friends });
    const key = request.headers()["guest-key"];
    const seen = (list) => ({
      isOwner: false, isSaved: s.saved, needsEmail: !signedIn,
      list: { ...list, owner: "Олена", items: list.items.map((w) => (s.marks[w.id] ? { ...w, mark: { mine: s.marks[w.id].key === key, name: s.marks[w.id].name, bought: false } } : w)) },
    });
    s.asked.push(`${method} ${api}`);
    if (api === "/wishlists") {
      if (method === "POST") s.lists.unshift({ id: `n${s.lists.length}`, marksOn: true, items: [], ...body() });
      return mine();
    }
    const shared = api.match(/^\/wishlists\/shared\/(\w+)(?:\/items\/(\d+)\/(\w+))?$/);
    if (shared) {
      const list = s.lists.find((l) => l.shareId && [l.shareId, l.id].includes(shared[1]));
      if (!list) return answer({ ua: "Такого списку немає" }, 404);
      if (signedIn === "owner") return answer({ ...seen(list), isOwner: true });
      if (signedIn === "friend" || !signedIn) s.guests = (s.guests ?? 0) + 1;
      if (shared[3] === "mark") {
        if (s.marks[shared[2]]) return answer({ ua: "Цей подарунок уже обрав хтось інший." }, 409);
        s.marks[shared[2]] = { name: body().name || undefined, key, email: body().email };
      }
      if (shared[3] === "unmark") delete s.marks[shared[2]];
      return answer(seen(list));
    }
    if (api.startsWith("/wishlists/saved/")) { s.saved = method === "POST"; return answer(seen(s.lists[0])); }
    const own = api.match(/^\/wishlists\/(\w+)(?:\/(items|share|marks)(?:\/(\w+))?)?$/);
    if (own) {
      const list = s.lists.find((l) => l.id === own[1]);
      if (own[2] === "marks") return answer(list.items.filter((w) => s.marks[w.id]).map((w) => ({ itemId: w.id, name: s.marks[w.id].name })));
      if (own[2] === "share") { if (own[3] || !list.shareId) list.shareId = `link${s.asked.length}`; else list.marksOn = body().marksOn; }
      else if (own[2] === "items") {
        if (method === "POST") list.items.unshift(body().certificateSum ? { id: 999, anySmell: false, wanted: false, removed: false, ...body() } : s.wish(body().productId, { smellId: body().smellId }));
        if (method === "PUT") Object.assign(list.items.find((w) => String(w.id) === own[3]), body());
        if (method === "DELETE") list.items = list.items.filter((w) => String(w.id) !== own[3]);
      } else if (method === "PUT") Object.assign(list, body());
      else if (method === "DELETE") s.lists = s.lists.filter((l) => l !== list);
      return mine();
    }
    if (api.includes("/optimized/filter")) return answer({ content: Object.values(catalog).map((p) => ({ ...p, image: photo(p.id), isInStore: true, published: true })), total: 3 });
    const product = api.match(/^\/product\/(\d+)$/);
    if (product) return answer({ ...catalog[product[1]], content: "", images: [], isInStore: true, category: { id: 1, name: "Все" } });
    if (api === "/order/web/save") { s.orders.push({ ...body(), key }); return answer({ id: "o", number: 5, sum: 1, toPay: 0 }); }
    if (api === "/gift/sales") { s.sales.push({ ...body(), key }); return answer({ id: "sale", sum: body().sum, state: "NEW", email: "x" }); }
    if (api === "/category" || api === "/brands/" || api === "/news/list") return answer([]);
    return answer({}, 404);
  });
  await page.addInitScript((signedIn) => {
    const token = JSON.stringify({ token: "t", expire: Date.now() + 86_400_000 });
    for (const key of ["v3.UserTokenData", "v3.TokenData"]) if (signedIn || !key.includes("User")) localStorage.setItem(key, token);
  }, Boolean(signedIn));
  await page.goto(`${vite.resolvedUrls.local[0].replace(/\/$/, "")}${path}`);
  return { page, errors };
}
const shot = async (page, name) => {
  if (!shots) return;
  await page.waitForTimeout(500); // the dialog opens slowly
  await page.screenshot({ path: `${shots}/${name}.png` });
};
const noSideScroll = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "nothing is wider than the screen");

test("a product goes into lists, also into a new one", async () => {
  const s = store();
  const { page, errors } = await open("/products", s);
  const card = page.locator("main").getByRole("button", { name: "Додати до бажанок" });
  // All three are in the lists already.
  await page.locator("main").getByRole("button", { name: "Уже в бажанках" }).first().waitFor();
  assert.equal(await card.count(), 0);
  await page.locator("main").getByRole("button", { name: "Уже в бажанках" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radio", { name: "39" }).waitFor();
  assert.equal(await dialog.getByRole("radio", { name: "39" }).getAttribute("aria-checked"), "true", "the variant that is wished");
  assert.equal(await dialog.getByRole("checkbox", { name: /День народження/ }).getAttribute("aria-checked"), "true");
  await shot(page, "web-add");
  await dialog.getByRole("radio", { name: "Будь-який" }).click();
  assert.equal(await dialog.getByRole("checkbox", { name: /День народження/ }).getAttribute("aria-checked"), "false");
  await dialog.getByRole("checkbox", { name: /Для дому/ }).click();
  await dialog.getByText("Створити новий").click();
  await page.getByLabel("Назва", { exact: true }).fill("Новий рік");
  await page.getByRole("radio", { name: "🎄" }).click();
  await shot(page, "web-new");
  await page.getByText("СТВОРИТИ", { exact: true }).click();
  assert.equal(await dialog.getByRole("checkbox", { name: /Новий рік/ }).getAttribute("aria-checked"), "true");
  await dialog.getByText("ГОТОВО").click();
  await dialog.waitFor({ state: "hidden" });
  const has = (title) => s.lists.find((l) => l.title === title).items.filter((w) => w.productId === 1).map((w) => w.smellId);
  assert.deepEqual([has("Для дому"), has("Новий рік"), has("День народження")], [[undefined], [undefined], [39]]);
  assert.equal(s.lists.find((l) => l.title === "Новий рік").icon, "🎄");
  assert.deepEqual(errors, []);
  await page.close();
});

test("the lists, on a computer and on a phone", async () => {
  for (const width of [1280, 360]) {
    const { page, errors } = await open("/wishlists", store(), { width });
    const main = page.locator("main");
    await main.getByText("5 бажань").or(main.getByText("4 бажання · за посиланням")).first().waitFor();
    await main.getByText("1 бажання · бачите лише ви").waitFor();
    await main.getByText("Марія · 1 бажання").waitFor();
    assert.equal(await main.getByText("48 днів").count(), 1);
    await noSideScroll(page);
    await shot(page, `web-lists-${width}`);
    assert.deepEqual(errors, []);
    await page.close();
  }
});

test("a guest is asked to sign in", async () => {
  const s = store();
  const { page } = await open("/products", s, { signedIn: false });
  await page.locator("main").getByRole("button", { name: "Додати до бажанок" }).first().click();
  await page.getByText("Увійдіть, щоб зберігати бажанки.").waitFor();
  assert.ok(!s.asked.includes("GET /wishlists"));
  await page.close();
});

test("the owner sees what was picked only after confirming, and not on the next visit", async () => {
  const s = store();
  const { page, errors } = await open("/wishlists/bd", s);
  const main = page.locator("main");
  await main.getByText("Подарунки — сюрприз").waitFor();
  await main.getByText("«саме бежеві, не білі»").waitFor();
  await shot(page, "web-owner");
  await main.getByText("Показати, що обрали").click();
  await page.getByText("ЗАЛИШИТИ СЮРПРИЗ").click();
  assert.ok(!s.asked.some((a) => a.endsWith("/marks")), "nothing is asked before the yes");
  await main.getByText("Показати, що обрали").click();
  await shot(page, "web-reveal");
  await page.getByText("Так, показати").click();
  await main.getByText("Обрано", { exact: true }).waitFor();
  assert.equal(await main.getByText("Марія").count(), 0);
  await shot(page, "web-revealed");
  await page.reload();
  await main.getByText("Подарунки — сюрприз").waitFor();
  assert.equal(await main.getByText("Обрано", { exact: true }).count(), 0);

  await main.getByLabel("Ще").nth(1).click();
  await page.getByRole("menuitem", { name: "Додати нотатку" }).click();
  await page.getByRole("textbox", { name: "Нотатка" }).fill("великий флакон");
  await page.getByText("ЗБЕРЕГТИ", { exact: true }).click();
  await main.getByText("«великий флакон»").waitFor();
  await main.getByLabel("Ще").nth(1).click();
  await page.getByRole("menuitem", { name: "Прибрати зі списку" }).click();
  await main.getByText("Velvet Petals").waitFor({ state: "hidden" });
  await main.getByText("Додати подарунковий сертифікат").click();
  await page.getByRole("button", { name: "500 грн", exact: true }).click();
  await page.getByText("ДОДАТИ", { exact: true }).click();
  await main.getByText("на суму 500 грн").waitFor();

  await main.getByText("ПОДІЛИТИСЯ").click();
  const dialog = page.getByRole("dialog");
  assert.equal(await dialog.getByRole("switch").isChecked(), true);
  await shot(page, "web-share");
  await dialog.getByRole("switch").click();
  await main.getByText("Подарунки — сюрприз").waitFor({ state: "detached" });
  await dialog.getByText("Замінити посилання").click();
  assert.equal(s.lists[0].shareId, "k7Qm2xVaPz");
  await dialog.getByText("Точно замінити?").click();
  await dialog.getByText(/wishlist\/link/).waitFor();
  assert.deepEqual(errors, []);
  await page.close();
});

test("sharing a private list makes the link, with marks on", async () => {
  const s = store();
  const { page } = await open("/wishlists/home", s, { width: 390 });
  await page.getByText("ПОДІЛИТИСЯ").click();
  await page.getByText(/littleamerica\.store\/wishlist\/link/).waitFor();
  assert.equal(s.asked.filter((a) => a === "POST /wishlists/home/share").length, 1);
  assert.equal(s.lists[1].marksOn, true);
  await noSideScroll(page);
  await page.close();
});

test("a guest picks, changes their mind and buys", async () => {
  const s = store();
  const { page, errors } = await open("/wishlist/k7Qm2xVaPz", s, { signedIn: false });
  const main = page.locator("main");
  await main.getByText("Вже обрано · Марія").waitFor();
  await main.getByText("Олена цього не побачить", { exact: false }).waitFor();
  const velvet = main.getByRole("article").filter({ hasText: "Velvet Petals" });
  await velvet.getByText("Я ПОДАРУЮ").click();
  await page.getByLabel("Ваше ім’я").fill("Андрій");
  await page.getByLabel("Email", { exact: true }).fill("andrii@");
  await page.getByText("ЛИШЕ ПОЗНАЧИТИ").click();
  await page.getByText("Перевірте адресу").waitFor();
  assert.equal(Object.keys(s.marks).length, 1, "nothing is sent with a wrong address");
  await page.getByLabel("Email", { exact: true }).fill("andrii@example.com");
  await shot(page, "web-mark");
  await page.getByText("ЛИШЕ ПОЗНАЧИТИ").click();
  await velvet.getByText("Ви подаруєте це").waitFor();
  await shot(page, "web-guest");
  assert.equal(Object.values(s.marks)[1].name, "Андрій");
  assert.equal(Object.values(s.marks)[1].email, "andrii@example.com");
  assert.match(Object.values(s.marks)[1].key, /^[0-9a-f]{40}$/);
  await velvet.getByLabel("Скасувати").click();
  await velvet.getByText("Я ПОДАРУЮ").click();
  assert.equal(await page.getByLabel("Ваше ім’я").inputValue(), "Андрій", "the name is remembered");
  await page.getByText("ПОЗНАЧИТИ Й КУПИТИ").click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("Cart")).length === 1);
  const cart = JSON.parse(await page.evaluate(() => localStorage.getItem("Cart")));
  assert.deepEqual(cart[0].wishes, [{ shareId: "k7Qm2xVaPz", itemId: s.lists[0].items[1].id }]);

  // Somebody else is faster.
  await page.keyboard.press("Escape");
  const cake = main.getByRole("article").filter({ hasText: "Strawberry" });
  await cake.getByText("Я ПОДАРУЮ").click();
  s.marks[s.lists[0].items[2].id] = { name: "Ірина", key: "third" };
  await page.getByText("ЛИШЕ ПОЗНАЧИТИ").click();
  await main.getByText("Цей подарунок уже обрав хтось інший.").waitFor();
  await cake.getByText("Вже обрано · Ірина").waitFor();

  await main.getByRole("article").filter({ hasText: "на суму 1000 грн" }).getByLabel("Купити").click();
  await page.waitForURL(/certificates$/);
  assert.equal(await page.getByRole("radio", { name: "1000 грн" }).getAttribute("aria-checked"), "true");
  for (const [label, value] of [["Ім’я", "Андрій"], ["Прізвище", "К"], ["Email", "a@example.com"]]) await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel("Номер мобільного").pressSequentially("671112233");
  await page.getByText("ПЕРЕЙТИ ДО ОПЛАТИ").click();
  await page.waitForURL(/certificates\/sale/);
  assert.deepEqual(s.sales[0].wish, { shareId: "k7Qm2xVaPz", itemId: s.lists[0].items[3].id });
  assert.equal(s.sales[0].key, Object.values(s.marks)[1].key);
  assert.deepEqual(errors, []);
  await page.close();
});

test("what is almost or already sold out", async () => {
  assert.deepEqual([{ certificateSum: 5 }, { product: { available: true, isInStore: true } }, { product: { available: false, isInStore: true } }, {}].map(canBuyWish), [true, true, false, false]);
  const s = store();
  const [slippers, velvet, cake] = s.lists[0].items;
  s.marks = {};
  slippers.product.left = 2;
  velvet.product.left = 1;
  cake.product.isInStore = false;
  for (const width of [1280, 360]) {
    const { page, errors } = await open("/wishlist/k7Qm2xVaPz", s, { width });
    const card = (text) => page.locator("main").getByRole("article").filter({ hasText: text });
    await card("Пухнасті").getByText("Залишилось 2 шт.").waitFor();
    await card("Velvet Petals").getByText("Залишилась 1 шт.").waitFor();
    await card("Strawberry").getByText("Немає в наявності").waitFor();
    assert.equal(await card("Strawberry").getByRole("button", { name: "Я ПОДАРУЮ" }).isDisabled(), true);
    assert.equal(await card("Strawberry").getByLabel("Купити").isDisabled(), true);
    await noSideScroll(page);
    await shot(page, `web-stock-${width}`);
    // The address of a client is known.
    await card("Velvet Petals").getByText("Я ПОДАРУЮ").click();
    await page.getByLabel("Ваше ім’я").waitFor();
    assert.equal(await page.getByLabel("Email", { exact: true }).count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
  }
  const { page } = await open("/wishlists/bd", s);
  await page.locator("main").getByText("Залишилась 1 шт.").waitFor();
  await page.locator("main").getByText("Немає в наявності").waitFor();
  await page.close();
});

test("an order takes the presents with it", async () => {
  const s = store();
  const { page } = await open("/wishlist/k7Qm2xVaPz", s, { signedIn: false });
  await page.locator("main").getByRole("article").filter({ hasText: "Velvet Petals" }).getByLabel("Купити").click();
  await page.goto(`${vite.resolvedUrls.local[0]}order`);
  const main = page.locator("main");
  await main.getByText("ОФОРМИТИ ЗАМОВЛЕННЯ").click();
  await page.getByPlaceholder("Ім'я").fill("Марія");
  await page.getByPlaceholder("Прізвище").fill("Коваленко");
  await page.getByPlaceholder("Номер мобільного").pressSequentially("671112233");
  await page.getByPlaceholder("Email").fill("maria@example.com");
  await main.getByText("ДАЛІ", { exact: true }).click();
  await main.getByRole("combobox").first().click();
  await page.getByRole("option", { name: /самовив/i }).click();
  await main.getByText(/^(ОФОРМИТИ ЗАМОВЛЕННЯ|ПЕРЕЙТИ ДО ОПЛАТИ)$/).click();
  await page.waitForFunction(() => localStorage.getItem("Cart") === "[]");
  assert.deepEqual(s.orders[0].wishes, [{ shareId: "k7Qm2xVaPz", itemId: s.lists[0].items[1].id }]);
  assert.match(s.orders[0].key, /^[0-9a-f]{40}$/);
  await page.close();
});

test("a shared link of the owner, and one that doesn't work", async () => {
  const s = store();
  const { page } = await open("/wishlist/k7Qm2xVaPz", s, { signedIn: "owner" });
  await page.waitForURL(/wishlists\/bd$/);
  await page.goto(`${vite.resolvedUrls.local[0]}wishlist/nothing`);
  await page.getByText("чи замінив посилання", { exact: false }).waitFor();
  await page.close();
});

test("a phone shows a shared list without scrolling to the side", async () => {
  const { page } = await open("/wishlist/k7Qm2xVaPz", store(), { signedIn: false, width: 360, height: 780 });
  await page.getByText("Вже обрано · Марія").waitFor();
  await noSideScroll(page);
  await shot(page, "web-guest-360");
  await page.close();
});

for (const signedIn of [false, "friend"])
  test(`the address of the owner's page is public, ${signedIn || "guest"}`, async () => {
    const s = store();
    const { page, errors } = await open("/wishlists/bd", s, { signedIn });
    await page.waitForURL("**/wishlist/k7Qm2xVaPz");
    await page.getByRole("heading", { name: "День народження" }).waitFor();
    assert.equal(await page.getByText("ЗМІНИТИ", { exact: true }).count(), 0);
    await page.goto(page.url().replace("/wishlist/k7Qm2xVaPz", "/wishlists/home"));
    await page.getByText("власник ще не поділився ним", { exact: false }).waitFor();
    assert.deepEqual(errors, []);
  });

test("the owner who isn't signed in is asked before seeing what was picked", async () => {
  const s = store();
  const { page, errors } = await open("/wishlists/bd", s);
  await page.getByText("ПОДІЛИТИСЯ", { exact: true }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/wishlists/bd");
  await page.getByRole("button", { name: "Акаунт" }).or(page.getByRole("button", { name: /account/i })).first().click();
  await page.getByText("Вийти", { exact: true }).click();
  await page.getByText("Це ваш список?", { exact: false }).waitFor();
  assert.equal(s.guests ?? 0, 0);
  assert.equal(await page.getByText("Марія").count(), 0);
  await shot(page, "web-own-signed-out");
  await page.getByText("ВІДКРИТИ ЯК ГІСТЬ").click();
  await page.waitForURL("**/wishlist/k7Qm2xVaPz");
  assert.deepEqual(errors, []);
});

test("a list that was made on another device opens for its owner by the link", async () => {
  const s = store();
  const { page } = await open("/wishlists", s, { signedIn: "owner" });
  await page.getByText("Для дому").waitFor();
  s.lists.push({ id: "new", title: "Новосілля", icon: "🏠", shareId: "newLink", marksOn: true, items: [] });
  await page.evaluate(() => { history.pushState(null, "", "/wishlist/newLink"); dispatchEvent(new PopStateEvent("popstate")); });
  await page.getByRole("heading", { name: "Новосілля" }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/wishlists/new");
});
