import { jsPDF } from "jspdf";
import qrcode from "qrcode-generator";
import type { Receipt } from "../api/types";
import { PT_MONO_BASE64 } from "./ptMonoFontBase64";

// The paper receipt, line by line the same as ReceiptCheckBuilder in the admin
// app prints it (smartseller/lib/helpers/esc_pos/receipt_check_builder.dart):
// 58 mm paper with 32 characters in a line. The client app has the same layout
// in receipt_layout.dart, change all three together.
//
// Differs from the paper only where the printer spoils it: the printer cuts what
// doesn't fit its column, here it is whole.

// Everything is in dots of the store's printer, 8 dots are 1 mm.
const DOT = 1 / 8;
const PAPER = 464;
const WIDTH = 384;
const MARGIN = (PAPER - WIDTH) / 2;
const CHAR = 12;
const LINE = 30;
const QR_MODULE = 6;
// The printer's library counts with a line of 372 dots in 12 columns.
const STEP = 372 / 32;
const at = (column: number) => (column === 0 ? 0 : (372 * column) / 12 - 1);

const FONT_NAME = "PTMono";

interface Style {
  bold?: boolean;
  underline?: boolean;
  charWidth?: number;
}

interface ReceiptText extends Style {
  text: string;
  x: number;
  y: number;
}

/** The admin app prints "200.0" and "199.75". */
export function money(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}.0` : String(rounded);
}

/** Splits a title the way the admin app does. Words longer than the column,
 * which the printer cuts, go on in the next line. */
export function wrapTitle(text: string, size = 20): string[] {
  if (text.length < size) return [text];
  const lines: string[] = [];
  for (const part of text.split(" ")) {
    let word = part.trim();
    if (lines.length > 0 && lines[lines.length - 1].length + word.length <= size) {
      lines[lines.length - 1] += ` ${word}`;
      continue;
    }
    while (word.length > size) {
      lines.push(word.slice(0, size));
      word = word.slice(size);
    }
    lines.push(word);
  }
  return lines;
}

const split = (text: string, size: number): string[] =>
  text.match(new RegExp(`.{1,${size}}`, "gsu")) ?? [""];

function makeQr(text: string) {
  // The same level as on the paper.
  const qr = qrcode(0, "H");
  qr.addData(text);
  qr.make();
  return qr;
}

/** Where every text of the receipt is, and how long the paper is. */
export function layOutReceipt(receipt: Receipt) {
  const texts: ReceiptText[] = [];
  let y = 20;

  const add = (text: string, x: number, style: Style = {}) =>
    texts.push({ text, x: MARGIN + Math.max(0, x), y, ...style });
  const skip = (lines = 1) => {
    y += LINE * lines;
  };
  const right = (text: string, column: number, columns: number, style?: Style) =>
    add(text, at(column + columns) - 5 - text.length * STEP, style);
  const left = (text: string) => {
    for (const part of split(text, 32)) {
      add(part, 0);
      skip();
    }
  };
  const center = (text: string, style: Style = {}, lineHeight = LINE) => {
    const charWidth = style.charWidth ?? CHAR;
    for (const part of split(text, Math.floor(WIDTH / charWidth))) {
      texts.push({ text: part, x: (PAPER - part.length * charWidth) / 2, y, ...style });
      y += lineHeight;
    }
  };
  const row = (label: string, value: string, bold = false) => {
    add(label, 0, { bold });
    if (label.length + value.length > 30) skip();
    for (const part of split(value, 31)) {
      right(part, 0, 12, { bold });
      skip();
    }
  };
  const rule = () => left("-".repeat(32));

  for (const name of receipt.shop) center(name, { bold: true, charWidth: 18 }, 38);
  if (receipt.taxNumber) {
    center(`ІПН: ${receipt.taxNumber}`);
    center(`ФОП ${receipt.seller ?? ""}`);
  }
  center(`Чек №${receipt.number}`, { bold: true });
  skip();
  add("Назва", at(0), { underline: true });
  right("К-сть", 7, 2, { underline: true });
  right("Ціна", 9, 3, { underline: true });
  skip(2);

  for (const item of receipt.lines) {
    const [first, ...rest] = wrapTitle(item.title);
    const count = String(item.count);
    add(first, at(0));
    add(count, (at(8) + at(9) - 5) / 2 - (count.length * STEP) / 2);
    right(money(item.sum), 9, 3);
    skip();
    rest.forEach(left);
    if (item.uktzed) left(`УКТЗЕД: ${item.uktzed}`);
    skip();
  }

  rule();
  const { coupon, payment, fiscal } = receipt;
  if (coupon) {
    // A discount of the store has no code.
    if (coupon.code) left(`Купон ${coupon.code}`);
    if (coupon.discountType === "PERCENT") {
      row(`Знижка ${coupon.discountValue}%`, `-${coupon.discount.toFixed(2)} грн`);
    } else {
      row("Знижка", `-${coupon.discountValue} грн`);
    }
  }
  row("Сума", money(receipt.sum));
  // "cash_card" has both. What paid nothing isn't mentioned, a certificate can cover everything.
  if ((payment.type === "cash" || payment.type === "cash_card") && payment.cashInput) {
    row("Готівка", money(payment.cashInput));
    row("Решта", money(payment.cashOutput ?? 0));
  }
  const cardSum = payment.cardSum ?? receipt.sum;
  if ((payment.type === "card" || payment.type === "cash_card") && cardSum > 0) {
    row("Карта", money(cardSum), true);
    row("ЕПЗ", payment.cardNumber ?? "", true);
    row("Термінал", payment.terminalId ?? "", true);
    row("Код авторизації", payment.authCode ?? "", true);
    row("RRN", payment.rrn ?? "", true);
    row("Номер чеку", payment.billNumber ?? "", true);
  }
  if (payment.certificateSum) row("Сертифікат", money(payment.certificateSum));
  rule();
  skip();

  if (receipt.createdAt) center(receipt.createdAt);
  left("Інстаграм: @little_america_");
  left("Інстаграм: @makeup_queen_ua");
  left("Сайт: littleamerica.store");
  left("Адреса: Б. Хмельницького 40а");
  let qr: { text: string; top: number } | null = null;
  if (fiscal) {
    skip();
    qr = { text: fiscal.checkUrl, top: y };
    y += makeQr(fiscal.checkUrl).getModuleCount() * QR_MODULE;
    skip();
    center("Фіскальний чек");
    row("ФН ПРРО", fiscal.cashRegister);
    row("ФН", fiscal.number);
    row("Статус роботи", "Онлайн");
  } else {
    center("Не є фіскальним чеком");
  }
  skip();
  return { texts, qr, height: y };
}

/** One page, as long as the paper receipt. Ready for `.save(filename)`. */
export function buildReceiptPdf(receipt: Receipt): jsPDF {
  const { texts, qr, height } = layOutReceipt(receipt);
  const size: [number, number] = [PAPER * DOT, height * DOT];
  const doc = new jsPDF({ unit: "mm", format: size, orientation: size[0] > size[1] ? "landscape" : "portrait" });
  doc.addFileToVFS("PTMono-Regular.ttf", PT_MONO_BASE64);
  doc.addFont("PTMono-Regular.ttf", FONT_NAME, "normal");
  doc.setFont(FONT_NAME, "normal");
  doc.setDrawColor(0, 0, 0);
  doc.setFillColor(0, 0, 0);
  // PT Mono has no bold, so bold text also gets an outline.
  doc.setLineWidth(0.8 * DOT);

  for (const { text, x, y, bold, underline, charWidth = CHAR } of texts) {
    // A character of PT Mono is 0.6 of its size wide.
    const fontSize = charWidth / 0.6;
    doc.setFontSize((fontSize * DOT * 72) / 25.4);
    doc.text(text, x * DOT, (y + fontSize * 0.885) * DOT, {
      renderingMode: bold ? "fillThenStroke" : "fill",
    });
    if (underline) doc.rect(x * DOT, (y + 25) * DOT, text.length * charWidth * DOT, DOT, "F");
  }

  if (qr) {
    const code = makeQr(qr.text);
    const count = code.getModuleCount();
    const start = (PAPER - count * QR_MODULE) / 2;
    for (let line = 0; line < count; line++) {
      for (let column = 0; column < count; column++) {
        if (!code.isDark(line, column)) continue;
        // Neighbours as one bar, or thin white lines show between them.
        let end = column + 1;
        while (end < count && code.isDark(line, end)) end++;
        doc.rect(
          (start + column * QR_MODULE) * DOT,
          (qr.top + line * QR_MODULE) * DOT,
          (end - column) * QR_MODULE * DOT,
          QR_MODULE * DOT,
          "F",
        );
        column = end;
      }
    }
  }
  return doc;
}
