import { useState } from "react";
import Box from "@mui/material/Box";
import FlatTextField from "../common/FlatTextField";
import AuthDrawerLayout from "./AuthDrawerLayout";
import AuthSubmitButton from "./AuthSubmitButton";
import AuthLinkRow from "./AuthLinkRow";
import { useAuth } from "../../auth/AuthContext";
import { useSocialSignIn } from "../../auth/useSocialSignIn";
import { apiErrorText, errorStatus } from "../../api/errors";
import { formatPhoneDisplay, parsePhoneDigits, toE164 } from "../../order/phone";
import { colors } from "../../theme/theme";

/**
 * Asks a new customer of Google or Apple for the phone, which neither of them gives. It can be skipped, as in the app:
 * Apple doesn't let anyone require it.
 */
export default function SocialPhoneScreen() {
  const auth = useAuth();
  const signIn = useSocialSignIn();
  const details = auth.social?.details;
  const [name, setName] = useState(details?.name ?? "");
  const [lastName, setLastName] = useState(details?.lastName ?? "");
  const [phone, setPhone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTaken, setIsTaken] = useState(false);

  const send = async (withPhone: boolean) => {
    if (!auth.social || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    setIsTaken(false);
    try {
      await signIn(auth.social.account, {
        name: name.trim(),
        lastName: lastName.trim(),
        ...(withPhone ? { phone: toE164(phone) } : { withoutPhone: true }),
      });
    } catch (e) {
      // The text says to log in to that account and link Google or Apple in its settings.
      setIsTaken(errorStatus(e) === 409);
      setError(apiErrorText(e, "Не вдалося увійти. Спробуйте ще раз."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthDrawerLayout
      title="ВАШ НОМЕР ТЕЛЕФОНУ"
      variant="back"
      onHeaderAction={() => auth.goTo("loginPhone")}
      error={error}
      footer={
        <>
          {isTaken && <AuthLinkRow prefix="Це ваш номер?" linkText="Увійти в той акаунт" onClick={() => auth.goTo("loginPhone")} />}
          <AuthSubmitButton text="ПРОДОВЖИТИ" onClick={() => send(true)} disabled={phone.length !== 9} loading={isSubmitting} />
          <AuthLinkRow prefix="Або" linkText="продовжити без номера" onClick={() => send(false)} />
        </>
      }
    >
      <Box sx={{ fontSize: 13, color: colors.additionalTextColor, lineHeight: 1.5 }}>
        За номером працює картка покупця на касі, а бонуси за покупки в магазині потрапляють у ваш акаунт. Це не
        обов’язково: номер можна додати пізніше в налаштуваннях.
      </Box>
      {!details?.name && (
        <>
          <FlatTextField placeholder="Ім'я" value={name} onChange={(e) => setName(e.target.value)} />
          <FlatTextField placeholder="Прізвище" value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </>
      )}
      <FlatTextField
        placeholder="Номер мобільного"
        type="tel"
        value={formatPhoneDisplay(phone)}
        onChange={(e) => setPhone(parsePhoneDigits(e.target.value))}
      />
      {details?.email && <Box sx={{ fontSize: 13, color: colors.additionalTextColor }}>Пошта: {details.email}</Box>}
    </AuthDrawerLayout>
  );
}
