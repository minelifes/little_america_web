// Runs in the installed Chrome, since entities are decoded by the browser.
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { port: 0 }, logLevel: "error" });
await vite.listen();
const browser = await chromium.launch({ channel: "chrome" });
test.after(() => Promise.all([browser.close(), vite.close()]));
const page = await browser.newPage();
await page.route("**/blank", (route) => route.fulfill({ contentType: "text/html", body: "<body></body>" }));
await page.goto(new URL("/blank", vite.resolvedUrls.local[0]).href);
const htmlToText = (source) =>
  page.evaluate(async (s) => (await import("/src/utils/htmlToText.ts")).htmlToText(s), source);

test("text pasted from Word", async () => {
  const p = (text) =>
    `<p class="MsoNormal" style="line-height: normal; background: white;"><span style="font-size: 12.0pt; mso-fareast-font-family: 'Times New Roman';">${text}</span></p>`;
  assert.equal(
    await htmlToText([p("Спосіб використання:"), p("Холдер прикріпіть&nbsp; на козирок / на ручку.&nbsp;")].join("\r\n")),
    "Спосіб використання:\nХолдер прикріпіть\u00a0 на козирок / на ручку.",
  );
});

test("lists, entities and line breaks", async () => {
  assert.equal(
    await htmlToText("<ul>\r\n<li><strong>Склад:</strong> олія</li>\r\n<li>&nbsp;</li>\r\n<li>Об&rsquo;єм: 259 мл</li>\r\n</ul>"),
    "• Склад: олія\n• Об’єм: 259 мл",
  );
  assert.equal(await htmlToText("<p>Cool&amp;Bright<br />Pink &mdash; 75 мл</p>"), "Cool&Bright\nPink — 75 мл");
});

test("plain text stays as it is", async () => {
  for (const text of ["", "\n", "Тканина: фланель.\n\nXS  (бюст 80-85см)\n", "вага < 5 кг & > 1 кг"]) {
    assert.equal(await htmlToText(text), text);
  }
});

test("scripts and styles are dropped, escaped markup stays text", async () => {
  assert.equal(await htmlToText("<style>p{color:red}</style><p>a<script>alert(1)</script>b</p>"), "ab");
  assert.equal(await htmlToText("<p>&lt;img src=x onerror=alert(1)&gt;</p>"), "<img src=x onerror=alert(1)>");
});
