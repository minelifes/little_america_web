import { useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import { useQueryClient } from "@tanstack/react-query";
import FlatTextField from "../common/FlatTextField";
import ToProductButton from "../common/ToProductButton";
import { apiErrorText } from "../../api/errors";
import { certificateApi } from "../../api/services";
import type { CertificateSale } from "../../api/types";
import { isEmail } from "../../certificates/certificate";
import { colors } from "../../theme/theme";

/** Sends a bought certificate again, to the same person or to another one. */
export default function SendCertificateDialog({ sale, onClose }: { sale: CertificateSale; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState(sale.recipientEmail ?? sale.email);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const send = async () => {
    setIsSending(true);
    setError(null);
    try {
      const to = email.trim();
      queryClient.setQueryData(["certificate", sale.id], await certificateApi.send(sale.id, to));
      void queryClient.invalidateQueries({ queryKey: ["account", "certificates"] });
      setSentTo(to);
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося надіслати лист. Спробуйте ще раз."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="send-certificate-title"
      slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pl: 3, pr: 1.5, pt: 2 }}>
        <Box id="send-certificate-title" component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 700 }}>
          {sentTo ? "Лист надіслано" : "Надіслати ще раз"}
        </Box>
        <IconButton aria-label="Закрити" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Box
        component="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (isEmail(email) && !isSending) void send();
        }}
        sx={{ p: 3, pt: 1, display: "flex", flexDirection: "column", gap: 2 }}
      >
        {sentTo ? (
          <Box sx={{ fontSize: 14, lineHeight: 1.6, overflowWrap: "anywhere" }}>Сертифікат надіслано на {sentTo}.</Box>
        ) : (
          <>
            <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>Залишилось надсилань: {sale.sendsLeft}</Box>
            <FlatTextField
              type="email"
              placeholder="Email"
              value={email}
              inputProps={{ "aria-label": "Email" }}
              onChange={(e) => {
                setError(null);
                setEmail(e.target.value);
              }}
            />
            {error && (
              <Box role="alert" sx={{ color: "#e53935", fontSize: 13 }}>
                {error}
              </Box>
            )}
            <ToProductButton text={isSending ? "НАДСИЛАЄМО…" : "НАДІСЛАТИ"} icon={() => null} width="100%" height={48} disabled={!isEmail(email) || isSending} />
          </>
        )}
      </Box>
    </Dialog>
  );
}
