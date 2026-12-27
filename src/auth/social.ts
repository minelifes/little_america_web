import type { SocialAccount } from "../api/types";

// Sign in with Google and Apple. Both open their own window and give an ID token, which only our server can check.
// The setup is in Google Cloud (client "Web client", Authorized JavaScript origins) and in Apple Developer (Services ID).
const GOOGLE_CLIENT_ID = "46395848021-4soibdj4l6f26mr0anfagehoifh5uo5s.apps.googleusercontent.com";
const APPLE_SERVICES_ID = "store.littleamerica.app.signin";
// The same address as on Android. Nothing is sent there from here: Apple's window answers the page that opened it.
const APPLE_REDIRECT_URL = "https://littleamerica.store/api/v3/client-auth/apple/callback";

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";
const APPLE_SCRIPT = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";

interface AppleAnswer {
  authorization: { id_token: string };
  /** Only the first time. */
  user?: { name?: { firstName?: string; lastName?: string } };
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: Record<string, unknown>) => void;
          renderButton: (container: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
    AppleID?: {
      auth: { init: (options: Record<string, unknown>) => void; signIn: () => Promise<AppleAnswer> };
    };
  }
}

const scripts = new Map<string, Promise<void>>();

function loadScript(src: string): Promise<void> {
  const known = scripts.get(src);
  if (known) return known;
  const loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // The next try loads it again.
      scripts.delete(src);
      script.remove();
      reject(new Error(`${src} is not available`));
    };
    document.head.appendChild(script);
  });
  scripts.set(src, loading);
  return loading;
}

/** Google allows one listener per page. The button that is on the screen now gets the answer. */
let onGoogle: ((account: SocialAccount) => void) | null = null;
let googleReady = false;

/** Google draws its button itself, any other one is not allowed to open its window. */
export async function renderGoogleButton(
  container: HTMLElement,
  text: "signin_with" | "signup_with" | "continue_with",
  width: number,
  onAccount: (account: SocialAccount) => void,
): Promise<void> {
  await loadScript(GOOGLE_SCRIPT);
  const id = window.google!.accounts.id;
  onGoogle = onAccount;
  if (!googleReady) {
    id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (answer: { credential: string }) => onGoogle?.({ provider: "GOOGLE", token: answer.credential }),
    });
    googleReady = true;
  }
  container.replaceChildren();
  id.renderButton(container, { type: "standard", theme: "outline", size: "large", text, width, logo_alignment: "center", locale: "uk" });
}

export interface AppleNonce {
  nonce: string;
  /** What Apple puts into its token. The server compares it with the nonce, so a stolen token alone is useless. */
  hash: string;
}

const hex = (bytes: Uint8Array) => [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");

export async function newAppleNonce(): Promise<AppleNonce> {
  const nonce = hex(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce));
  return { nonce, hash: hex(new Uint8Array(hash)) };
}

/** Apple answers only to the domain of the return address, so on localhost its window would wait forever. */
export const isAppleAvailable = () => location.origin === new URL(APPLE_REDIRECT_URL).origin;

/** Before the click: browsers block a window that opens after waiting for something. */
export async function prepareApple(): Promise<AppleNonce> {
  await loadScript(APPLE_SCRIPT);
  return newAppleNonce();
}

/** Null when the person closed the window. */
export async function askApple({ nonce, hash }: AppleNonce): Promise<SocialAccount | null> {
  const { auth } = window.AppleID!;
  auth.init({ clientId: APPLE_SERVICES_ID, scope: "name email", redirectURI: APPLE_REDIRECT_URL, nonce: hash, usePopup: true });
  try {
    const { authorization, user } = await auth.signIn();
    return { provider: "APPLE", token: authorization.id_token, nonce, name: user?.name?.firstName, lastName: user?.name?.lastName };
  } catch (error) {
    const reason = (error as { error?: string } | null)?.error;
    if (reason === "popup_closed_by_user" || reason === "user_cancelled_authorize") return null;
    throw error;
  }
}
