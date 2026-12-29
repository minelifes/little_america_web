import type { Wish, WishRef } from "../api/types";

/** Ready icons, the same as in the app. */
export const LIST_ICONS = ["🎂", "🎄", "💍", "🍼", "🏡", "💄", "🧸", "✈️", "🎓", "🐶", "📚"];

/** Under the plus. Any other emoji can be typed. */
export const MORE_ICONS = [
  "🎁", "🎉", "🎈", "🥳", "💝", "❤️", "💕", "⭐", "✨", "🌸", "🌷", "🌻", "🍀", "🐱", "🐰", "🦄", "🦋", "👶", "👧", "👦", "👩", "👨", "👵", "👴",
  "👗", "👠", "👜", "💅", "🧴", "🕯️", "☕", "🍫", "🍭", "🍰", "🍷", "🏠", "🛋️", "🛁", "🌴", "🏖️", "⛷️", "🚗", "⚽", "🎮", "🎧", "🎸", "🎨", "📷", "💻", "👻",
];

/** The first emoji of a text, also one made of several signs. */
export function firstEmoji(text: string): string | null {
  for (const { segment } of new Intl.Segmenter("uk", { granularity: "grapheme" }).segment(text)) {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(segment) && !/[\p{L}\p{N}<>&"']/u.test(segment)) return segment;
  }
  return null;
}

function form(n: number, one: string, few: string, many: string): string {
  const tens = n % 100;
  if (tens > 10 && tens < 20) return many;
  return n % 10 === 1 ? one : n % 10 > 1 && n % 10 < 5 ? few : many;
}

export const wishCount = (n: number) => `${n} ${form(n, "бажання", "бажання", "бажань")}`;
export const dayCount = (n: number) => `${n} ${form(n, "день", "дні", "днів")}`;

const at = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
};

/** Days until yyyy-MM-dd by the clock of the visitor. Negative after it. */
export function daysLeft(day: string, now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Rounded: a day with a clock change has 23 or 25 hours.
  return Math.round((at(day).getTime() - today.getTime()) / 86_400_000);
}

/** For a small badge. Null when the day is over. */
export function countdown(day: string, now = new Date()): string | null {
  const left = daysLeft(day, now);
  return left < 0 ? null : left === 0 ? "Сьогодні" : left === 1 ? "Завтра" : dayCount(left);
}

/** "14 лютого", with the year when asked. */
export const dayText = (day: string, withYear = false) =>
  at(day)
    .toLocaleDateString("uk-UA", { day: "numeric", month: "long", ...(withYear && { year: "numeric" }) })
    .replace(/\s*р\.$/, "");

/** "14 лютого · ще 48 днів" */
export function eventText(day: string, withYear = false, now = new Date()): string {
  const left = daysLeft(day, now);
  const when = left < 0 ? "вже минуло" : left === 0 ? "сьогодні" : left === 1 ? "завтра" : `ще ${dayCount(left)}`;
  return `${dayText(day, withYear)} · ${when}`;
}

export const shareLink = (shareId: string) => `https://littleamerica.store/wishlist/${shareId}`;

/** UAH */
export const wishPrice = (wish: Wish): number | undefined =>
  wish.certificateSum ?? (wish.product && wish.product.price * ((100 - wish.product.discount) / 100));

/** A certificate never runs out. */
export const canBuyWish = (wish: Wish) => wish.certificateSum !== undefined || Boolean(wish.product?.available && wish.product.isInStore);

export const wishTitle = (wish: Wish) =>
  wish.certificateSum !== undefined ? "Подарунковий сертифікат" : (wish.product?.title ?? "Товару більше немає");

export const wishAbout = (wish: Wish) =>
  wish.certificateSum !== undefined ? `на суму ${wish.certificateSum} грн` : wish.anySmell ? "будь-який варіант" : (wish.smell ?? wish.product?.subTitle ?? "");

/** One more present for a line of the cart. */
export const joinWishes = (now: WishRef[] = [], added: WishRef[] = []): WishRef[] => [
  ...now.filter((w) => !added.some((a) => a.shareId === w.shareId && a.itemId === w.itemId)),
  ...added,
];

const OWN = "OwnWishlists";

const ownLists = (): string[] => {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(OWN) ?? "[]");
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch {
    return [];
  }
};

/** Lists whose owner used this browser. Without signing in they would see what friends picked, so they are asked first. */
export const isOwnList = (id: string) => ownLists().includes(id);

export function rememberOwnList(id: string) {
  if (isOwnList(id)) return;
  try {
    localStorage.setItem(OWN, JSON.stringify([id, ...ownLists()].slice(0, 100)));
  } catch {
    // Private browsing.
  }
}

const KEY = "GuestKey";
const NAME = "GuestName";
const EMAIL = "GuestEmail";
let keyNow: string | undefined;

/** Known only to this browser: a guest who marked a present can take the mark back. */
export function guestKey(): string {
  if (keyNow) return keyNow;
  try {
    keyNow = localStorage.getItem(KEY) ?? undefined;
  } catch {
    // Private browsing: it lives until the page is closed.
  }
  if (!keyNow) {
    keyNow = Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      localStorage.setItem(KEY, keyNow);
    } catch {
      // The same.
    }
  }
  return keyNow;
}

function remembered(key: string, value?: string): string {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key) ?? "";
  } catch {
    return value ?? "";
  }
}

/** What the guest typed the last time. */
export const guestName = (name?: string) => remembered(NAME, name);
export const guestEmail = (email?: string) => remembered(EMAIL, email);
