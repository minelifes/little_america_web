import { useState } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import AddIcon from "@mui/icons-material/Add";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import CloseIcon from "@mui/icons-material/Close";
import FlatTextField from "../common/FlatTextField";
import ToProductButton from "../common/ToProductButton";
import { apiErrorText, errorStatus } from "../../api/errors";
import { useReceivedCertificates } from "../../api/hooks";
import { certificateApi } from "../../api/services";
import { useCart } from "../../cart/CartContext";
import { coverWith, usableGifts } from "../../certificates/certificate";
import { moneyText } from "../../coupons/coupon";
import { colors } from "../../theme/theme";

const PINK = "#dc5682";

/** The gift certificates of the cart: enter a number, see what is lost, remove. Works for guests too. */
export default function CartCertificates() {
  const cart = useCart();
  const [adding, setAdding] = useState(false);

  // Nothing to pay for.
  if (cart.subtotal <= 0) return null;
  const { lost, extra } = coverWith(cart.certificates, cart.subtotal - cart.discount);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {cart.certificates.map(({ number, sum }) => (
        <Box
          key={number}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            minHeight: 48,
            pl: 2,
            pr: "6px",
            borderRadius: "12px",
            backgroundColor: "#fdeff3",
            fontSize: 14,
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
            Сертифікат <b>{number}</b>
            {extra.includes(number) && (
              <Box sx={{ fontSize: 12, color: colors.additionalTextColor }}>Не знадобиться і залишиться у вас</Box>
            )}
          </Box>
          <Box component="span" sx={{ whiteSpace: "nowrap" }}>
            {moneyText(sum)} UAH
          </Box>
          <IconButton aria-label={`Прибрати сертифікат ${number}`} onClick={() => cart.removeCertificate(number)}>
            <CloseIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Box>
      ))}

      {lost > 0 && (
        <Box role="status" sx={{ px: 2, py: 1.5, borderRadius: "12px", backgroundColor: "#fff6e6", fontSize: 13, lineHeight: 1.5 }}>
          Залишок {moneyText(lost)} UAH не зберігається. Додайте ще щось, щоб використати весь сертифікат.
        </Box>
      )}

      {cart.toPay > 0 && (
        <Box
          component="button"
          type="button"
          onClick={() => setAdding(true)}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            width: "100%",
            minHeight: 48,
            px: 2,
            border: "1px dashed rgba(220,86,130,0.5)",
            borderRadius: "12px",
            background: "none",
            color: colors.mainTextColor,
            fontFamily: "inherit",
            fontSize: 14,
            fontWeight: 700,
            textAlign: "left",
            cursor: "pointer",
            transition: "background-color 200ms ease",
            "&:hover": { backgroundColor: "#fdeff3" },
          }}
        >
          {cart.certificates.length > 0 ? (
            <AddIcon sx={{ fontSize: 20, color: PINK }} />
          ) : (
            <CardGiftcardIcon sx={{ fontSize: 20, color: PINK }} />
          )}
          {cart.certificates.length > 0 ? "Додати сертифікат" : "Є подарунковий сертифікат?"}
        </Box>
      )}

      {adding && <AddCertificateDialog onClose={() => setAdding(false)} />}
    </Box>
  );
}

function AddCertificateDialog({ onClose }: { onClose: () => void }) {
  const cart = useCart();
  const [number, setNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const { data: received } = useReceivedCertificates();
  const gifts = usableGifts(received ?? [], cart.certificates);

  const add = async (number: string) => {
    setIsChecking(true);
    setError(null);
    try {
      const found = await certificateApi.check(number.trim());
      if (cart.certificates.some((c) => c.number === found.number)) {
        setError("Цей сертифікат уже додано");
        return;
      }
      cart.addCertificate(found);
      onClose();
    } catch (e) {
      setError(
        errorStatus(e) === 404
          ? "Такого сертифіката не існує. Перевірте номер."
          : apiErrorText(e, "Не вдалося перевірити сертифікат. Спробуйте ще раз."),
      );
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="add-certificate-title"
      slotProps={{ paper: { sx: { borderRadius: "20px" } } }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pl: 3, pr: 1.5, pt: 2 }}>
        <Box id="add-certificate-title" component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 700 }}>
          Додати сертифікат
        </Box>
        <IconButton aria-label="Закрити" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Box>
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (number.trim() && !isChecking) void add(number);
        }}
        sx={{ p: 3, pt: 1, display: "flex", flexDirection: "column", gap: 2 }}
      >
        <Box sx={{ fontSize: 14, lineHeight: 1.5, color: colors.additionalTextColor }}>
          Введіть номер із сертифіката. Він є на звороті та в листі. Сертифікат використовується один раз, залишок не
          зберігається.
        </Box>
        {gifts.length > 0 && (
          <Box role="group" aria-label="Подаровані вам" sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            <Box sx={{ fontSize: 14, fontWeight: 700 }}>Подаровані вам</Box>
            {gifts.map((gift) => (
              <Box
                key={gift.number}
                component="button"
                type="button"
                disabled={isChecking}
                onClick={() => void add(gift.number)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  minHeight: 48,
                  px: 2,
                  border: "none",
                  borderRadius: "12px",
                  backgroundColor: "#fdeff3",
                  color: colors.mainTextColor,
                  fontFamily: "inherit",
                  fontSize: 14,
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
                  <b>{gift.number}</b>
                  <Box sx={{ fontSize: 12, color: colors.additionalTextColor }}>Від кого: {gift.from}</Box>
                </Box>
                <Box component="span" sx={{ whiteSpace: "nowrap", fontWeight: 700 }}>
                  {moneyText(gift.sum)} UAH
                </Box>
              </Box>
            ))}
          </Box>
        )}
        <FlatTextField
          autoFocus={gifts.length === 0}
          placeholder="Номер сертифіката"
          value={number}
          inputProps={{ maxLength: 24, "aria-label": "Номер сертифіката", autoCapitalize: "characters", autoComplete: "off", spellCheck: false }}
          onChange={(e) => {
            setError(null);
            setNumber(e.target.value.toUpperCase());
          }}
        />
        {error && (
          <Box role="alert" sx={{ color: "#e53935", fontSize: 13 }}>
            {error}
          </Box>
        )}
        <ToProductButton text="ДОДАТИ ДО ЗАМОВЛЕННЯ" icon={() => null} width="100%" height={48} disabled={!number.trim() || isChecking} />
      </Box>
    </Dialog>
  );
}
