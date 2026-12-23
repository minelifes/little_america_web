import { isAxiosError, type AxiosInstance } from "axios";
import type { TokenData, UserTokenData } from "./types";

const PROJECT_ID = "little_america";
const PROJECT_TOKEN = "FPe8PnefrjYRrJALe4sQyfSC5qwqvUM6AMzzBEmPGMwKjyuApwEazjyXfdwsqD5=";

// Refetch slightly before actual expiry so an in-flight request never races
// a token that expires mid-flight.
const EXPIRY_BUFFER_MS = 30_000;

// v2 logins lack a signed tenant. Require a fresh login after the cutover.
try {
  for (const key of ["UserTokenData", "TokenData", "AuthUserDisplay"]) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
} catch {
  // Storage can be disabled. The new keys never read legacy credentials.
}

// A tiny in-memory + localStorage cache, factored out so the anonymous
// "website" token and the logged-in user's token (see below) can each get
// their own independent slot with the same read/write/clear behavior.
//
// `write` optionally accepts `persist: false` — backing the "Зберегти
// данні" (remember me) checkbox on the login screen: unchecked, the token
// goes to sessionStorage instead (cleared when the tab closes) rather than
// localStorage. Not from Dart; a reasonable/standard interpretation of that
// checkbox since it's a purely client-side storage choice.
function createTokenStore<T extends { expire: number }>(storageKey: string) {
  let memory: T | null = null;

  const read = (): T | null => {
    try {
      const raw = localStorage.getItem(storageKey) ?? sessionStorage.getItem(storageKey);
      if (!raw) return null;
      if (!memory || JSON.stringify(memory) !== raw) memory = JSON.parse(raw) as T;
      return memory;
    } catch {
      return memory;
    }
  };

  const write = (data: T, persist = true) => {
    memory = data;
    try {
      if (persist) {
        localStorage.setItem(storageKey, JSON.stringify(data));
        sessionStorage.removeItem(storageKey);
      } else {
        sessionStorage.setItem(storageKey, JSON.stringify(data));
        localStorage.removeItem(storageKey);
      }
    } catch {
      // localStorage/sessionStorage can throw in private-browsing/quota-
      // exceeded cases — the in-memory cache still works for the rest of
      // the session.
    }
  };

  const clear = () => {
    memory = null;
    try {
      localStorage.removeItem(storageKey);
      sessionStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const isValid = (data: T | null): data is T => !!data && data.expire > Date.now() + EXPIRY_BUFFER_MS;

  return { read, write, clear, isValid };
}

const websiteTokenStore = createTokenStore<TokenData>("v3.TokenData");

const userKey = "v3.UserTokenData";
const userTokenStore = createTokenStore<UserTokenData>(userKey);
export const SESSION_ENDED = "littleamerica:session-ended";
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === userKey && event.newValue === null) {
      window.dispatchEvent(new Event(SESSION_ENDED));
    }
  });
}
let renewing: Promise<string | null> | null = null;

function endSession() {
  userTokenStore.clear();
  window.dispatchEvent(new Event(SESSION_ENDED));
}

function renew(client: AxiosInstance, current: UserTokenData): Promise<string | null> {
  if (renewing) return renewing;
  const run = async () => {
    const latest = userTokenStore.read();
    if (latest?.token !== current.token) return latest?.token ?? null;
    let persist = false;
    try { persist = localStorage.getItem(userKey) !== null; } catch { /* session only */ }
    try {
      const { data } = await client.post<UserTokenData>("/api/v3/session/refresh", {});
      if (userTokenStore.read()?.token !== current.token) return null;
      userTokenStore.write(data, persist);
      return data.token;
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 401) throw error;
      if (userTokenStore.read()?.token === current.token) endSession();
      return null;
    }
  };
  renewing = (navigator.locks ? navigator.locks.request(userKey, run) : run())
    .finally(() => { renewing = null; });
  return renewing;
}

let pendingFetch: Promise<TokenData | null> | null = null;

async function requestNewWebsiteToken(client: AxiosInstance): Promise<TokenData | null> {
  try {
    const { data } = await client.post<TokenData>("/api/v3/auth/website", {
      project: PROJECT_ID,
      token: PROJECT_TOKEN,
    });
    websiteTokenStore.write(data);
    return data;
  } catch {
    return null;
  }
}

export async function getValidToken(client: AxiosInstance): Promise<string | null> {
  const cachedUser = userTokenStore.read();
  if (cachedUser) {
    if (cachedUser.expire > Date.now() + EXPIRY_BUFFER_MS) return cachedUser.token;
    if ((cachedUser.refreshExpire ?? 0) > Date.now()) {
      const fresh = await renew(client, cachedUser);
      if (fresh) return fresh;
    } else {
      endSession();
    }
  }

  const cachedWebsite = websiteTokenStore.read();
  if (websiteTokenStore.isValid(cachedWebsite)) return cachedWebsite.token;

  if (!pendingFetch) {
    pendingFetch = requestNewWebsiteToken(client).finally(() => {
      pendingFetch = null;
    });
  }
  const fresh = await pendingFetch;
  return fresh?.token ?? null;
}

/**
 * The server answered 401 to `rejected`: the password was changed elsewhere,
 * the server keys were replaced, or the clock of this device is slow. Prepares
 * the next token and says whether the request may be sent again.
 *
 * Only a read may continue as a guest. A write is never repeated under another
 * identity than the one it was made with.
 */
export async function recoverFromRejectedToken(
  client: AxiosInstance,
  rejected: string,
  isRead: boolean,
): Promise<boolean> {
  if (websiteTokenStore.read()?.token === rejected) {
    websiteTokenStore.clear();
    return true;
  }
  const user = userTokenStore.read();
  if (user && (user.token !== rejected || (await renew(client, user)))) return true;
  return isRead;
}

/** Stores the token returned by a successful login/register response, replacing whatever was previously used for API auth (anonymous or a prior session). `remember: false` keeps it session-only (see createTokenStore). */
export function setUserToken(data: UserTokenData, remember = true) {
  userTokenStore.write(data, remember);
}

export function clearUserToken() {
  userTokenStore.clear();
}

export function hasValidUserToken(): boolean {
  const user = userTokenStore.read();
  return !!user && Math.max(user.expire, user.refreshExpire ?? 0) > Date.now();
}

export const AUTH_HEADERS_PROJECT_ID = PROJECT_ID;
