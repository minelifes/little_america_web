import { useAuth } from "./AuthContext";
import { nameFromToken } from "./userDisplay";
import { authUserApi } from "../api/services";
import type { SocialAccount, SocialAnswers } from "../api/types";
import { parsePhoneDigits } from "../order/phone";

/** Signs in, or asks a new customer for the phone first (SocialPhoneScreen), which sends the same account again. */
export function useSocialSignIn() {
  const auth = useAuth();
  return async (account: SocialAccount, answers: SocialAnswers = {}) => {
    const { token, details } = await authUserApi.social(account, answers);
    if (!token) {
      auth.setSocial({ account, details });
      auth.goTo("socialPhone");
      return;
    }
    auth.setSocial(null);
    auth.onAuthSuccess(token, { name: nameFromToken(token) });
    // The answer has no phone, and the account may have one from before.
    authUserApi.me().then(
      ({ phone }) => auth.updateUserDisplay({ phone: parsePhoneDigits(phone) || undefined }),
      () => undefined,
    );
  };
}
