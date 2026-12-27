import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import AppleIcon from "@mui/icons-material/Apple";
import CircularProgress from "@mui/material/CircularProgress";
import { askApple, isAppleAvailable, prepareApple, renderGoogleButton, type AppleNonce } from "../../auth/social";
import type { SocialAccount, SocialProvider } from "../../api/types";

type Verb = "signin_with" | "signup_with" | "continue_with";

const APPLE_TEXT: Record<Verb, string> = {
  signin_with: "Увійти через Apple",
  signup_with: "Зареєструватися через Apple",
  continue_with: "Продовжити через Apple",
};

interface SocialButtonsProps {
  verb: Verb;
  providers?: SocialProvider[];
  /** The server is checking the answer of the last click. */
  busy: boolean;
  onAccount: (account: SocialAccount) => void;
  onError: () => void;
}

/** The buttons of Google and Apple, of the same size as Apple wants. */
export default function SocialButtons({ verb, providers = ["GOOGLE", "APPLE"], busy, onAccount, onError }: SocialButtonsProps) {
  const google = useRef<HTMLDivElement>(null);
  const apple = useRef<AppleNonce | null>(null);
  const [isGoogleOff, setIsGoogleOff] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const latest = useRef({ onAccount, onError });
  useEffect(() => {
    latest.current = { onAccount, onError };
  });

  const hasGoogle = providers.includes("GOOGLE") && !isGoogleOff;
  const hasApple = providers.includes("APPLE") && isAppleAvailable();

  useEffect(() => {
    const container = google.current;
    if (!hasGoogle || !container) return;
    renderGoogleButton(container, verb, Math.min(400, Math.floor(container.clientWidth)), (account) => latest.current.onAccount(account))
      // An ad blocker or no internet: the other ways to sign in stay.
      .catch(() => setIsGoogleOff(true));
  }, [hasGoogle, verb]);

  useEffect(() => {
    if (hasApple) prepareApple().then((ready) => { apple.current = ready; }, () => undefined);
  }, [hasApple]);

  const handleApple = async () => {
    if (isAsking || busy) return;
    setIsAsking(true);
    try {
      const account = await askApple(apple.current ?? (await prepareApple()));
      if (account) latest.current.onAccount(account);
    } catch {
      latest.current.onError();
    } finally {
      setIsAsking(false);
    }
  };

  if (!hasGoogle && !hasApple) return null;
  return (
    <Box
      aria-busy={busy}
      sx={{ width: "100%", maxWidth: 400, mx: "auto", display: "flex", flexDirection: "column", gap: "10px", ...(busy && { opacity: 0.5, pointerEvents: "none" }) }}
    >
      {hasGoogle && <Box ref={google} sx={{ minHeight: 40, colorScheme: "light" }} />}
      {hasApple && (
        <Box
          component="button"
          type="button"
          onClick={handleApple}
          disabled={isAsking || busy}
          sx={{
            height: 40,
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            border: "1px solid #dadce0",
            borderRadius: "4px",
            backgroundColor: "#ffffff",
            color: "#000000",
            fontFamily: "system-ui, -apple-system, Roboto, sans-serif",
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
            "&:hover": { backgroundColor: "#f8f9fa" },
          }}
        >
          {isAsking ? <CircularProgress size={18} sx={{ color: "#000000" }} /> : <AppleIcon sx={{ fontSize: 20, mt: "-3px" }} />}
          {APPLE_TEXT[verb]}
        </Box>
      )}
    </Box>
  );
}
