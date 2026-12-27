import { useState } from "react";
import Box from "@mui/material/Box";
import SocialButtons from "./SocialButtons";
import { useSocialSignIn } from "../../auth/useSocialSignIn";
import { apiErrorText } from "../../api/errors";
import type { SocialAccount } from "../../api/types";
import { ROUTES } from "../../routes";
import { colors } from "../../theme/theme";

const FAILED = "Не вдалося увійти. Спробуйте ще раз.";

/** Google and Apple under the form of login or registration. */
export default function SocialSignIn({ verb }: { verb: "signin_with" | "signup_with" }) {
  const signIn = useSocialSignIn();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAccount = async (account: SocialAccount) => {
    setIsBusy(true);
    setError(null);
    try {
      await signIn(account);
    } catch (e) {
      setError(apiErrorText(e, FAILED));
    } finally {
      setIsBusy(false);
    }
  };

  const line = <Box sx={{ flex: 1, height: "1px", backgroundColor: "rgba(0,0,0,0.12)" }} />;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, fontSize: 13, color: colors.additionalTextColor }}>
        {line}або{line}
      </Box>
      <SocialButtons verb={verb} busy={isBusy} onAccount={handleAccount} onError={() => setError(FAILED)} />
      {error && (
        <Box sx={{ color: "#e53935", fontSize: 13 }} role="alert">
          {error}
        </Box>
      )}
      <Box sx={{ fontSize: 12, lineHeight: 1.5, textAlign: "center", color: colors.additionalTextColor, "& a": { color: "inherit" } }}>
        Продовжуючи через Google або Apple, ви погоджуєтесь з{" "}
        <a href={ROUTES.terms} target="_blank" rel="noreferrer">Умовами використання</a> та{" "}
        <a href={ROUTES.privacy} target="_blank" rel="noreferrer">Політикою конфіденційності</a>
      </Box>
    </Box>
  );
}
