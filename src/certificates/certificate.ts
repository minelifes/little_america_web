import type { GiftCertificate, ReceivedCertificate } from "../api/types";

export const PRESET_SUMS = [300, 500, 1000, 1500, 2000];
export const GREETING_LENGTH = 120;
export const LETTER_LENGTH = 500;

/** What was typed as a sum. There is no upper limit, the field takes 7 digits. */
export const parseSum = (text: string): number => Number(text.replace(/\D/g, "").slice(0, 7));

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isEmail = (text: string): boolean => EMAIL.test(text.trim());

export interface CertificateCover {
  /** What the certificates pay. */
  covered: number;
  /** What is left for money. */
  toPay: number;
  /** What is lost: a certificate is used in full. */
  lost: number;
  /** Numbers that the order doesn't need, because the ones before them cover it. They are not used. */
  extra: string[];
}

/** Of the letters in "1000 грн" on the certificate, in % of its width. A long sum is smaller to fit the printed line. */
export const sumSize = (sum: number): number => Math.min(9.1, 40.4 / (String(sum).length * 0.58 + 2.21));

/** Gifts that can still pay for this order. */
export const usableGifts = (received: ReceivedCertificate[], added: GiftCertificate[]): ReceivedCertificate[] =>
  received.filter((gift) => !gift.used && !gift.blocked && !added.some((c) => c.number === gift.number));

const round = (value: number) => Math.round(value * 100) / 100;

/** The same as on the server: one after another, until the order is covered. */
export function coverWith(certificates: GiftCertificate[], total: number): CertificateCover {
  let left = total;
  let lost = 0;
  const extra: string[] = [];
  for (const { number, sum } of certificates) {
    if (left <= 0) extra.push(number);
    else {
      lost = Math.max(0, sum - left);
      left = Math.max(0, round(left - sum));
    }
  }
  return { covered: round(total - left), toPay: left, lost: round(lost), extra };
}

const STORAGE_KEY = "CertificateSales";

/** What a guest bought in this browser, to save it in the account after they sign in. */
export function guestSales(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function write(ids: string[]) {
  try {
    if (ids.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.slice(-20)));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private browsing: the certificate is still in the email.
  }
}

export const rememberSale = (id: string) => write([...guestSales().filter((i) => i !== id), id]);
export const forgetSale = (id: string) => write(guestSales().filter((i) => i !== id));
