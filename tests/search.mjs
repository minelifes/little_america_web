// The search of the header, in the installed Chrome with a made-up server.
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const vite = await createServer({ server: { port: 0 }, logLevel: "error" });
await vite.listen();
const browser = await chromium.launch({ channel: "chrome" });
test.after(() => Promise.all([browser.close(), vite.close()]));

const product = (id, found = {}) => ({
  id, title: `Товар ${id}`, subTitle: `Опис ${id}`, image: "", discount: 0, isInStore: true, price: 100, leftCount: 1, ...found,
});

test("shows the code or the barcode only when it was found by it", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  page.setDefaultTimeout(10_000);
  await page.route(/littleamerica\.store\/api\//, (route) => {
    if (!route.request().url().includes("/product/optimized/filter")) return route.fulfill({ status: 404, json: {} });
    if (route.request().method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
    }
    const { text } = route.request().postDataJSON();
    const content = text === "3180" ? [product(1, { foundCode: text }), product(2)] : [product(3, { foundBarcode: text })];
    return route.fulfill({ json: { content, total: content.length }, headers: { "access-control-allow-origin": "*" } });
  });
  await page.goto(vite.resolvedUrls.local[0]);
  await page.getByRole("button", { name: "search" }).first().click();
  const input = page.getByPlaceholder("Пошук").first();
  await input.fill("3180");
  await page.getByText("Код: 3180").waitFor();
  assert.equal(await page.getByText(/^Код: /).count(), 1);
  assert.equal(await page.getByText("Опис 2").count(), 1);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await input.fill("4820000000017");
  await page.getByText("Штрихкод: 4820000000017").waitFor();
  assert.equal(await page.getByText(/^Код: /).count(), 0);
  await page.close();
});
