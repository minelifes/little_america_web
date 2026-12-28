// The checkout when a product is sold meanwhile, in the installed Chrome with a made-up server.
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { maxInStock, stockProblem } from "../src/order/stock.ts";

const vite = await createServer({ server: { port: 0 }, logLevel: "error" });
await vite.listen();
const browser = await chromium.launch({ channel: "chrome" });
test.after(() => Promise.all([browser.close(), vite.close()]));

const line = (productId, count = 1, smell) => ({
  productId, count, smell, productTitle: `Товар ${productId}`, productPrice: 100, productImage: "", discount: 0, sum: 100 * count,
});
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };

test("variants of a product share its stock", () => {
  const items = [line(1, 2, { id: 1 }), line(1, 2, { id: 2 }), line(2, 5)];
  assert.equal(stockProblem({}, items, items[0]), undefined);
  assert.equal(stockProblem({ 1: 3 }, items, items[0]), "Залишилось лише 3 шт.");
  assert.equal(stockProblem({ 1: 0 }, items, items[1]), "Немає в наявності");
  assert.equal(stockProblem({ 1: 4 }, items, items[1]), undefined);
  assert.equal(stockProblem({ 1: 0 }, items, items[2]), undefined);
  assert.equal(maxInStock({ 1: 3 }, items, items[0], 10), 2);
  assert.equal(maxInStock({ 1: 5 }, items, items[0], 10), 3);
  assert.equal(maxInStock({}, items, items[0], 10), 10);
});

/** The order page with these products. `left` is what the server has, as in its answers. */
async function open(items, left) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: 2 });
  page.setDefaultTimeout(10_000);
  const orders = [];
  await page.route(/littleamerica\.store\/api\//, (route) => {
    const request = route.request();
    const answer = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const url = request.url();
    if (url.includes("/product/last") || url.includes("/optimized/filter")) {
      const content = [{ id: 9, title: "Товар 9", subTitle: "", image: "", discount: 0, isInStore: true, price: 50, leftCount: 3 }];
      return answer(url.includes("filter") ? { content, total: 1 } : content);
    }
    if (/\/product\/9$/.test(url)) return answer({ id: 9, title: "Товар 9", smells: [], images: [], isInStore: true, price: 50 });
    if (url.includes("/order/web/save")) {
      const order = request.postDataJSON();
      orders.push(order);
      const outOfStock = order.orderDetails.filter((i) => i.count > (left[i.product] ?? 9))
        .map((i) => ({ product: i.product, title: `Товар ${i.product}`, left: left[i.product] }));
      return outOfStock.length > 0 ? answer({ ua: "Закінчився", outOfStock }, 409) : answer({ id: "new", number: 77, sum: 100, toPay: 100 });
    }
    if (url.includes("token") || url.includes("auth")) return answer({ token: "x", expire: Date.now() + 9e6 });
    return answer({}, 404);
  });
  await page.addInitScript((cart) => {
    if (!sessionStorage.getItem("filled")) localStorage.setItem("Cart", cart);
    sessionStorage.setItem("filled", "1");
  }, JSON.stringify(items));
  await page.goto(`${vite.resolvedUrls.local[0]}order`);
  return { page, orders };
}
const main = (page) => page.locator("main");
const toOrder = (page) => main(page).getByText("ОФОРМИТИ ЗАМОВЛЕННЯ").click();

async function fillAndSend(page) {
  await toOrder(page);
  await page.getByPlaceholder("Ім'я").fill("Марія");
  await page.getByPlaceholder("Прізвище").fill("Коваленко");
  await page.getByPlaceholder("Номер мобільного").pressSequentially("671112233");
  await page.getByPlaceholder("Email").fill("maria@example.com");
  await main(page).getByText("ДАЛІ", { exact: true }).click();
  await main(page).getByRole("combobox").first().click();
  await page.getByRole("option", { name: /самовив/i }).click();
  await main(page).getByText(/Зв’яжіться зі мною/).click();
  await send(page);
}
const send = (page) => main(page).getByText(/^(ОФОРМИТИ ЗАМОВЛЕННЯ|ПЕРЕЙТИ ДО ОПЛАТИ)$/).click();

test("the client returns to the cart, and everything typed stays", async () => {
  const { page, orders } = await open([line(1), line(2, 3), line(3)], { 1: 0, 2: 2 });
  await fillAndSend(page);
  await main(page).getByText("Поки ви оформлювали замовлення").waitFor();
  assert.equal(await main(page).getByText("Немає в наявності").count(), 1);
  assert.equal(await main(page).getByText("Залишилось лише 2 шт.").count(), 1);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  // Not until the cart is changed.
  assert.equal(await main(page).getByRole("button", { name: "ОФОРМИТИ ЗАМОВЛЕННЯ" }).isDisabled(), true);
  await main(page).getByLabel("Видалити товар").first().click();
  await main(page).getByLabel("decrease").first().click();
  assert.equal(await main(page).getByText("Поки ви оформлювали замовлення").count(), 0);
  await toOrder(page);
  assert.equal(await page.getByPlaceholder("Прізвище").inputValue(), "Коваленко");
  await main(page).getByText("ДАЛІ", { exact: true }).click();
  await send(page);
  await page.waitForFunction(() => localStorage.getItem("Cart") === "[]");
  assert.equal(orders.length, 2);
  assert.deepEqual(orders[1].orderDetails.map((i) => [i.product, i.count]), [[2, 2], [3, 1]]);
  for (const field of ["client", "deliveryMethod", "paymentMethod", "contactRequested"]) assert.deepEqual(orders[1][field], orders[0][field]);
  assert.equal(orders[1].contactRequested, true);
  await page.close();
});

test("what was typed stays when the only product is gone", async () => {
  const { page } = await open([line(1)], { 1: 0 });
  await fillAndSend(page);
  await main(page).getByText("Немає в наявності").waitFor();
  await main(page).getByLabel("Видалити товар").click();
  await page.waitForURL((url) => url.pathname === "/");
  // Another product instead, without a reload.
  await main(page).getByText("Товар 9").first().waitFor();
  await main(page).getByLabel("Додати в кошик").first().click();
  await page.waitForFunction(() => localStorage.getItem("Cart").includes("Товар 9"));
  await page.getByLabel("cart", { exact: true }).first().click();
  await page.getByRole("dialog").getByText("ОФОРМИТИ ЗАМОВЛЕННЯ").click();
  await toOrder(page);
  assert.equal(await page.getByPlaceholder("Прізвище").inputValue(), "Коваленко");
  assert.equal(await page.getByPlaceholder("Email").inputValue(), "maria@example.com");
  await page.close();
});
