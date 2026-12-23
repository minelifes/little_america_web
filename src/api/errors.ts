import { isAxiosError } from "axios";

export function errorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}

/**
 * Text for the customer. The backend answers errors as {ua, en, ru}, and its
 * login and rate-limit filters wrap the same object in `message`.
 */
export function apiErrorText(error: unknown, fallback: string): string {
  if (!isAxiosError(error) || !error.response || error.response.status >= 500) return fallback;
  const data = error.response.data as { ua?: unknown; message?: { ua?: unknown } } | null | undefined;
  const text = data?.message?.ua ?? data?.ua;
  return typeof text === "string" && text ? text : fallback;
}
