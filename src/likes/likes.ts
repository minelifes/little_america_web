import { useSyncExternalStore } from "react";

const KEY = "v3.Likes";
/** How many the server takes at once when a guest signs in. */
const MOST = 500;
const listeners = new Set<() => void>();
let raw: string | null = null;
let ids: number[] = [];

/** Likes of a guest live in this browser only, newest first. After signing in they join the account. */
export function guestLikes(): number[] {
  let stored = raw;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    // Private browsing: they live until the page is closed.
  }
  if (stored !== raw) {
    raw = stored;
    ids = parse(stored);
  }
  return ids;
}

function parse(text: string | null): number[] {
  try {
    const value: unknown = JSON.parse(text ?? "[]");
    return Array.isArray(value) ? value.filter((id): id is number => Number.isInteger(id)) : [];
  } catch {
    return [];
  }
}

export function saveGuestLikes(next: number[]) {
  ids = next.slice(0, MOST);
  raw = JSON.stringify(ids);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // The same.
  }
  listeners.forEach((tell) => tell());
}

export const withLike = (list: number[], id: number, liked: boolean) => {
  const others = list.filter((other) => other !== id);
  return liked ? [id, ...others] : others;
};

export const useGuestLikes = () => useSyncExternalStore(subscribe, guestLikes);

function subscribe(tell: () => void) {
  listeners.add(tell);
  // Another tab.
  window.addEventListener("storage", tell);
  return () => {
    listeners.delete(tell);
    window.removeEventListener("storage", tell);
  };
}
