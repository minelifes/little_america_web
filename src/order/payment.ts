import type { OnlinePayment, OnlinePaymentState } from "../api/types";

export const PAYMENT_STATES: Record<OnlinePaymentState, { label: string; bg: string; color: string }> = {
  UNPAID: { label: "Очікує оплати", bg: "#FDEEDD", color: "#E08A2E" },
  PROCESSING: { label: "Обробляється", bg: "#EFE8FA", color: "#8B6FD1" },
  FAILED: { label: "Оплата не пройшла", bg: "#FDE7E7", color: "#E53935" },
  PAID: { label: "Оплачено", bg: "#E4F6E9", color: "#3FAE5C" },
  REFUNDED: { label: "Кошти повернено", bg: "rgba(0,0,0,0.06)", color: "rgba(0,0,0,0.5)" },
  CANCELLED: { label: "Скасовано", bg: "rgba(0,0,0,0.06)", color: "rgba(0,0,0,0.5)" },
};

export const canPay = (state: OnlinePaymentState | undefined): boolean => state === "UNPAID" || state === "FAILED";

/** The bank sends the customer back before it tells the server, so the page asks for a while. */
const FAST_MS = 3_000;
const SLOW_MS = 15_000;
const FAST_CHECKS = 40;
const LAST_CHECK = 160;

/** When to ask again, or false when the answer won't change by itself. */
export function nextCheck(state: OnlinePaymentState | undefined, checks: number): number | false {
  if (state !== undefined && state !== "UNPAID" && state !== "PROCESSING") return false;
  if (checks >= LAST_CHECK) return false;
  return checks < FAST_CHECKS ? FAST_MS : SLOW_MS;
}

/** What the page is waiting for, or null when it isn't asking the server any more. */
export function waitingText(state: OnlinePaymentState | undefined, checks: number, isOffline: boolean): string | null {
  if (state === undefined || isOffline || nextCheck(state, checks) === false) return null;
  return state === "PROCESSING" ? "Чекаємо на відповідь банку…" : "Чекаємо на оплату…";
}

/** The address of the bank's page, or null when there is nothing to pay any more. */
export function bankPage(payment: OnlinePayment): string | null {
  return payment.pageUrl?.startsWith("https://") ? payment.pageUrl : null;
}
