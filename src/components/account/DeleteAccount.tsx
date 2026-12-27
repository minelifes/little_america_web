import { useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import SettingsTextLink from "./SettingsTextLink";
import { useAuth } from "../../auth/AuthContext";
import { useDeleteAccount } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import { colors } from "../../theme/theme";

/** The same as in the app: the account is deleted for good, only orders and receipts stay. */
export default function DeleteAccount() {
  const auth = useAuth();
  const remove = useDeleteAccount();
  const [isAsking, setIsAsking] = useState(false);

  const close = () => {
    if (remove.isPending) return;
    setIsAsking(false);
    remove.reset();
  };

  const confirm = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        // The server has already ended every session of the account.
        auth.logout();
        auth.open("loginPhone", "Акаунт видалено.");
      },
    });

  return (
    <>
      <SettingsTextLink text="ВИДАЛИТИ АКАУНТ" color="#e53935" onClick={() => setIsAsking(true)} />
      <Dialog
        open={isAsking}
        onClose={close}
        fullWidth
        maxWidth="xs"
        aria-labelledby="delete-account-title"
        aria-describedby="delete-account-text"
        slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
      >
        <Box sx={{ p: 3 }}>
          <Box id="delete-account-title" sx={{ fontSize: 18, fontWeight: 700 }}>
            Видалити акаунт?
          </Box>
          <Box id="delete-account-text" sx={{ mt: 1.5, fontSize: 14, lineHeight: 1.5, color: colors.additionalTextColor }}>
            Ваші особисті дані, бонуси, купони, обране, адреси й відгуки буде видалено назавжди. Магазин збереже лише
            замовлення та чеки для обліку.
          </Box>
          {remove.isError && (
            <Box role="alert" sx={{ mt: 2, fontSize: 13, color: "#e53935" }}>
              {apiErrorText(remove.error, "Не вдалося видалити акаунт. Спробуйте ще раз.")}
            </Box>
          )}
          <Box sx={{ mt: 3, display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 3 }}>
            <SettingsTextLink text="СКАСУВАТИ" onClick={close} disabled={remove.isPending} />
            <SettingsTextLink
              text={remove.isPending ? "ВИДАЛЯЄМО..." : "ТАК, ВИДАЛИТИ"}
              color="#e53935"
              onClick={confirm}
              disabled={remove.isPending}
            />
          </Box>
        </Box>
      </Dialog>
    </>
  );
}
