import { useState } from "react";
import Box from "@mui/material/Box";
import FlatTextField from "../common/FlatTextField";
import AuthDrawerLayout from "./AuthDrawerLayout";
import AuthSubmitButton from "./AuthSubmitButton";
import AuthLoginOrRegisterLinks from "./AuthLoginOrRegisterLinks";
import { useAuth } from "../../auth/AuthContext";
import { authUserApi } from "../../api/services";
import { apiErrorText } from "../../api/errors";
import { isEmailValid } from "../../auth/validation";
import { colors } from "../../theme/theme";

// Step 1 of 3 in the reset-password flow — matches the reference screenshot
// exactly. On success, moves to ForgotCodeScreen (a step the user asked to
// be inserted here, with no screenshot of its own — see that file).
export default function ForgotEmailScreen() {
  const auth = useAuth();
  const [email, setEmail] = useState(auth.resetEmail);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid = isEmailValid(email);

  const handleSubmit = async () => {
    if (!valid || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await authUserApi.forgotPassword({ email: email.trim() });
      auth.setResetEmail(email.trim());
      auth.goTo("forgotCode");
    } catch (e) {
      setError(
        apiErrorText(e, "Не вдалося надіслати лист. Перевірте пошту та спробуйте ще раз."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthDrawerLayout
      title="ВІДНОВЛЕННЯ ПАРОЛЯ"
      variant="back"
      onHeaderAction={() => auth.goTo("loginPhone")}
      error={error}
      footer={
        <>
          <AuthSubmitButton
            text="ВІДПРАВИТИ"
            onClick={handleSubmit}
            disabled={!valid}
            loading={isSubmitting}
          />
          <AuthLoginOrRegisterLinks />
        </>
      }
    >
      <Box
        sx={{
          fontSize: 13,
          color: colors.additionalTextColor,
          lineHeight: 1.5,
        }}
      >
        {auth.notice ??
          "Введіть пошту вашого акаунту. Якщо вона зареєстрована, на неї прийде код. Якщо пошти в акаунті немає, попросіть продавця додати її."}
      </Box>
      <FlatTextField
        placeholder="Пошта"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
    </AuthDrawerLayout>
  );
}
