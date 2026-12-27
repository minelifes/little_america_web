import { useState } from "react";
import Box from "@mui/material/Box";
import AppleIcon from "@mui/icons-material/Apple";
import SocialButtons from "../auth/SocialButtons";
import SettingsTextLink from "./SettingsTextLink";
import googleLogo from "../../assets/google.svg";
import { useLinkSocial, useProfile, useUnlinkSocial } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import type { SocialAccount, SocialProvider } from "../../api/types";
import { colors } from "../../theme/theme";

const PROVIDERS: { id: SocialProvider; title: string }[] = [
  { id: "GOOGLE", title: "Google" },
  { id: "APPLE", title: "Apple" },
];
const FAILED = "Не вдалося змінити спосіб входу. Спробуйте ще раз.";

/** Google and Apple as further ways into the account the customer already has. The app has the same in personal data. */
export default function LinkedAccounts() {
  const { data: profile } = useProfile();
  const link = useLinkSocial();
  const unlink = useUnlinkSocial();
  const [asking, setAsking] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!profile) return null;
  // A server that is too old to tell has nothing linked.
  const linked = profile.linked ?? [];

  const failed = (e: unknown) => setError(apiErrorText(e, FAILED));
  const handleLink = (account: SocialAccount) => {
    setError(null);
    link.mutate(account, { onError: failed });
  };
  const handleUnlink = (provider: SocialProvider) => {
    setError(null);
    unlink.mutate(provider, { onError: failed, onSettled: () => setAsking(null) });
  };

  const free = PROVIDERS.filter(({ id }) => !linked.includes(id)).map(({ id }) => id);
  return (
    <Box component="section" aria-labelledby="linked-accounts" sx={{ mt: 5, maxWidth: 420 }}>
      <Box id="linked-accounts" sx={{ fontSize: 18, fontWeight: 600, mb: 1 }}>
        Вхід через Google та Apple
      </Box>
      <Box sx={{ fontSize: 13, lineHeight: 1.5, mb: 2, color: colors.additionalTextColor }}>
        Прив’яжіть Google або Apple, щоб входити в цей акаунт без пароля.
      </Box>
      {PROVIDERS.filter(({ id }) => linked.includes(id)).map(({ id, title }) => (
        <Box key={id} sx={{ minHeight: 48, display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 1.5, rowGap: 1, py: 1 }}>
          {id === "GOOGLE" ? <img src={googleLogo} alt="" width={20} height={20} /> : <AppleIcon sx={{ fontSize: 22, mx: "-1px" }} />}
          <Box sx={{ flex: 1, fontSize: 14 }}>
            <b>{title}</b> прив’язано
          </Box>
          {asking === id ? (
            <Box sx={{ display: "flex", gap: 3 }}>
              <SettingsTextLink text="СКАСУВАТИ" onClick={() => setAsking(null)} disabled={unlink.isPending} />
              <SettingsTextLink text="ТАК, ВІДВ’ЯЗАТИ" color="#e53935" onClick={() => handleUnlink(id)} disabled={unlink.isPending} />
            </Box>
          ) : (
            <SettingsTextLink text="ВІДВ’ЯЗАТИ" color="#e53935" onClick={() => setAsking(id)} />
          )}
        </Box>
      ))}
      {free.length > 0 && (
        <Box sx={{ mt: 1, "& > div": { mx: 0 } }}>
          {/* A new key draws Google's button again after the list changes. */}
          <SocialButtons key={free.join()} verb="continue_with" providers={free} busy={link.isPending} onAccount={handleLink} onError={() => setError(FAILED)} />
        </Box>
      )}
      {error && (
        <Box role="alert" sx={{ mt: 2, fontSize: 13, color: "#e53935" }}>
          {error}
        </Box>
      )}
    </Box>
  );
}
