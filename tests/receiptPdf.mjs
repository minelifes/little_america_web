import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
  appType: "custom",
  logLevel: "error",
});
test.after(() => vite.close());
const { buildReceiptPdf, layOutReceipt, money } = await vite.ssrLoadModule("/src/utils/receiptPdf.ts");

const card = {
  cardSum: 149.75, cardNumber: "444411******1111", terminalId: "S0235372", authCode: "782225", rrn: "326911877736",
  billNumber: "532",
};
// The same sale as in test/helpers/receipt.dart of the client app.
const receipt = {
  number: "1200",
  shop: ["Little America", "Makeup Queen"],
  taxNumber: "1234567890",
  seller: "Коваль А.І.",
  lines: [
    { title: "Скраб для тіла Tree Hut Watermelon 510 г", count: 2, sum: 233.31, uktzed: "3304990000" },
    { title: "Блиск для губ", count: 1, sum: 99.75 },
  ],
  coupon: { code: "LOVE10", discountType: "PERCENT", discountValue: 10, discount: 33.31 },
  sum: 299.75,
  payment: { type: "cash_card", ...card, cashInput: 200, cashOutput: 100, certificateSum: 50 },
  createdAt: "25.12.2026 10:15:00",
  fiscal: {
    cashRegister: "4000123456",
    number: "3001234567",
    checkUrl:
      "https://cabinet.tax.gov.ua/cashregs/check?id=3001234567&date=20261225&time=1015&fn=4000123456&sm=299.75",
  },
};

/** The texts of each printed line, joined with "|". */
function lines(changes = {}) {
  const byLine = new Map();
  for (const { text, y } of layOutReceipt({ ...receipt, ...changes }).texts) {
    byLine.set(y, [...(byLine.get(y) ?? []), text]);
  }
  return [...byLine.values()].map((texts) => texts.join("|"));
}

const cardRows = [
  "Карта|149.75", "ЕПЗ|444411******1111", "Термінал|S0235372", "Код авторизації|782225", "RRN|326911877736",
  "Номер чеку|532",
];
const rule = "-".repeat(32);

test("the PDF has the same lines as the paper receipt", () => {
  // What SmartSeller sent to the printer for this sale. The printer cuts
  // "К-сть", the card number and the RRN, here they are whole.
  assert.deepEqual(lines(), [
    "Little America", "Makeup Queen", "ІПН: 1234567890", "ФОП Коваль А.І.", "Чек №1200",
    "Назва|К-сть|Ціна",
    "Скраб для тіла Tree|2|233.31", "Hut Watermelon 510 г", "УКТЗЕД: 3304990000", "Блиск для губ|1|99.75",
    rule,
    "Купон LOVE10", "Знижка 10%|-33.31 грн", "Сума|299.75", "Готівка|200.0", "Решта|100.0", ...cardRows, "Сертифікат|50.0",
    rule,
    "25.12.2026 10:15:00", "Інстаграм: @little_america_", "Інстаграм: @makeup_queen_ua", "Сайт: littleamerica.store",
    "Адреса: Б. Хмельницького 40а",
    "Фіскальний чек", "ФН ПРРО|4000123456", "ФН|3001234567", "Статус роботи|Онлайн",
  ]);
});

test("the receipt shows how the order was paid", () => {
  const cases = [
    [{ type: "cash_card", ...card, cashInput: 50 }, ["Готівка|50.0", "Решта|0.0", ...cardRows]],
    [{ type: "card", ...card }, cardRows],
    // The server sends the whole sum as cardSum here too.
    [{ type: "cash", cashInput: 300, cashOutput: 0.25, cardSum: 299.75 }, ["Готівка|300.0", "Решта|0.25"]],
    [{ certificateSum: 299.75 }, ["Сертифікат|299.75"]],
    [{ certificateSum: 0 }, []],
    // What paid nothing isn't mentioned.
    [{ type: "cash", cashInput: 0, cashOutput: 0, certificateSum: 299.75 }, ["Сертифікат|299.75"]],
    [{ type: "card", ...card, cardSum: 0, certificateSum: 299.75 }, ["Сертифікат|299.75"]],
    [{ type: "cash_card", ...card, cashInput: 0, cashOutput: 0, cardSum: 0, certificateSum: 299.75 }, ["Сертифікат|299.75"]],
    [{ type: "cash_card", ...card, cashInput: 300, cardSum: 0 }, ["Готівка|300.0", "Решта|0.0"]],
    [{ type: "cash_card", ...card, cashInput: 0, cashOutput: 0 }, cardRows],
    // Cash always has its change, also 0.
    [{ type: "cash", cashInput: 299.75, cashOutput: 0 }, ["Готівка|299.75", "Решта|0.0"]],
  ];
  for (const [payment, rows] of cases) {
    const all = lines({ payment });
    assert.deepEqual(all.slice(all.indexOf("Сума|299.75") + 1, all.lastIndexOf(rule)), rows);
  }
});

test("a discount of the store and several coupons", () => {
  const discount = { discountType: "AMOUNT", discountValue: 129.98, discount: 129.98 };
  const store = lines({ coupon: { code: "", ...discount } });
  assert.ok(store.includes("Знижка|-129.98 грн"));
  assert.doesNotMatch(store.join("\n"), /Купон/);
  const several = lines({ coupon: { code: "LA100, LOVE10, BIRTHDAY2026, SUMMER", ...discount } });
  assert.ok(several.some((l) => l.startsWith("Купон LA100, LOVE10")));
  assert.ok(several.every((l) => l.length <= 33));
});

test("a sale without a coupon and a fiscal receipt", () => {
  const all = lines({ coupon: undefined, fiscal: undefined, createdAt: undefined, taxNumber: undefined });
  assert.equal(all.at(-1), "Адреса: Б. Хмельницького 40а");
  // Nothing says if it is fiscal or not.
  assert.doesNotMatch(all.join("\n"), /Купон|ІПН|іскальн|ФН|undefined|null/);
  assert.ok(lines({ coupon: { code: "LA100", discountType: "AMOUNT", discountValue: 100, discount: 100 } })
    .includes("Знижка|-100 грн"));
});

test("sums have no float noise", () => {
  assert.equal(money(239.98000000000002), "239.98");
  assert.equal(money(300), "300.0");
});

test("everything stays on the paper and nothing overlaps", () => {
  const { texts } = layOutReceipt({
    ...receipt,
    seller: "Коваль-Мельниченко Олександра Володимирівна",
    lines: [{ title: "Дуже-довге-слово-без-жодного-пробілу та ще кілька слів", count: 12, sum: 12999.75 }],
    payment: { type: "card", ...card, rrn: "3".repeat(40), billNumber: "251225AbCdEfGhIjKlMnOp" },
  });
  texts.forEach((a, i) => {
    const end = a.x + a.text.length * (a.charWidth ?? 12);
    assert.ok(a.x >= 40 && end <= 426, a.text);
    for (const b of texts.slice(i + 1)) if (b.y === a.y) assert.ok(b.x >= end, `${a.text} ${b.text}`);
  });
});

test("the PDF is one page as wide as the paper", () => {
  const doc = buildReceiptPdf(receipt);
  assert.equal(doc.getNumberOfPages(), 1);
  assert.equal(Math.round(doc.internal.pageSize.getWidth()), 58);
  // To look at it: RECEIPT_PDF=/tmp/receipt.pdf node --test tests/receiptPdf.mjs
  if (process.env.RECEIPT_PDF) writeFileSync(process.env.RECEIPT_PDF, Buffer.from(doc.output("arraybuffer")));
});
