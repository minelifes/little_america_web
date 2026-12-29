import axios, { isAxiosError } from "axios";
import { REST_API_URL } from "./constants";
import { AUTH_HEADERS_PROJECT_ID, getValidToken, recoverFromRejectedToken } from "./auth";
import { guestKey } from "../wishlists/wishlists";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Set on the one repeat after a 401, so that it can't loop. */
    repeated?: boolean;
  }
}

// Ported from lib/app/networking/services/http.dart
export const httpClient = axios.create({
  baseURL: REST_API_URL,
  // Without a timeout, a hung/CORS-blocked request never settles and the
  // page's skeletons sit there indefinitely, which reads as a freeze.
  timeout: 10000,
});

httpClient.interceptors.request.use(async (config) => {
  const path = config.url ?? "";
  config.headers.set("ProjectID", AUTH_HEADERS_PROJECT_ID);
  // Who picks a present or buys it, see wishlists.ts.
  if (/^\/api\/v2\/(wishlists\/shared\/|order\/web\/save|gift\/sales$)/.test(path)) config.headers.set("Guest-Key", guestKey());
  if (path.startsWith("/api/v3/")) {
    config.headers.set("X-Session-Mode", "browser");
    config.withCredentials = true;
    // Public account operations must work before a session exists.
    if (!["/api/v3/client-auth/me", "/api/v3/client-auth/change-password", "/api/v3/client-auth/delete-account",
      "/api/v3/client-auth/link", "/api/v3/client-auth/unlink"].includes(path)) {
      return config;
    }
  }
  const token = await getValidToken(httpClient);
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

// The request interceptor above attaches the new token to the repeat.
httpClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401) throw error;
  const config = error.config;
  const sent = config?.headers.get("Authorization");
  if (!config || config.repeated || typeof sent !== "string") throw error;
  const isRead = (config.method ?? "get").toLowerCase() === "get";
  const again = await recoverFromRejectedToken(httpClient, sent.replace(/^Bearer /, ""), isRead);
  if (!again) throw error;
  return httpClient.request({ ...config, repeated: true });
});
