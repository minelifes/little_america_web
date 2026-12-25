import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FlatTextField from "../common/FlatTextField";
import RequiredFieldsNote from "./RequiredFieldsNote";
import ToProductButton from "../common/ToProductButton";
import { useAuth } from "../../auth/AuthContext";
import { couponApi } from "../../api/services";
import { apiErrorText, errorStatus } from "../../api/errors";
import { couponFits, discountText } from "../../coupons/coupon";
import type { Coupon } from "../../api/types";
import { formatPhoneDisplay, parsePhoneDigits } from "../../order/phone";

export interface PersonalData {
  name: string;
  lastname: string;
  /** Raw 9-digit national number, no leading 0/country code/spaces — see order/phone.ts. Matches Dart's 9-digit phone field. */
  phone: string;
  email: string;
  promoCode: string;
}

export const emptyPersonalData: PersonalData = { name: "", lastname: "", phone: "", email: "", promoCode: "" };

// Ported from OrderUserData.isAllDataPassed() in order_user_data.dart.
export function isPersonalDataValid(data: PersonalData): boolean {
  const isNameValid = data.name.trim().length > 2;
  const isSurnameValid = data.lastname.trim().length > 2;
  const isPhoneValid = data.phone.length === 9;
  const isEmailValid = data.email.trim() === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim());
  return isNameValid && isSurnameValid && isPhoneValid && isEmailValid;
}

interface OrderUserDataStepProps {
  value: PersonalData;
  onChange: (value: PersonalData) => void;
  onNext: () => void;
  subtotal: number;
  coupon: Coupon | null;
  onCouponChange: (coupon: Coupon | null) => void;
}

// Ported from lib/resources/pages/order_page/widgets/order_user_data.dart —
// fields/validation rules match exactly (name/lastname length>2, phone===9
// digits, email valid-or-empty). The coupon field is new UI, the Dart one was
// never finished.
export default function OrderUserDataStep({
  value,
  onChange,
  onNext,
  subtotal,
  coupon,
  onCouponChange,
}: OrderUserDataStepProps) {
  const auth = useAuth();
  const [promoOpen, setPromoOpen] = useState(coupon !== null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const set = (patch: Partial<PersonalData>) => onChange({ ...value, ...patch });
  const valid = isPersonalDataValid(value);
  const code = value.promoCode.trim();

  /** True when the typed code works. */
  const applyCoupon = async (): Promise<boolean> => {
    setIsChecking(true);
    setPromoError(null);
    try {
      const found = await couponApi.check(code);
      if (!couponFits(found, subtotal)) {
        setPromoError(`Сума замовлення має бути більшою за ${discountText(found)}`);
        return false;
      }
      onCouponChange(found);
      set({ promoCode: "" });
      return true;
    } catch (e) {
      setPromoError(
        errorStatus(e) === 404
          ? "Такого промокоду не існує"
          : apiErrorText(e, "Не вдалося перевірити промокод. Спробуйте ще раз."),
      );
      return false;
    } finally {
      setIsChecking(false);
    }
  };

  // A code that was typed but not applied must not be lost silently.
  const handleNext = async () => {
    if (code && auth.isLoggedIn && !coupon && !(await applyCoupon())) {
      setPromoOpen(true);
      return;
    }
    onNext();
  };

  return (
    <Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Box sx={{ fontSize: 15, fontWeight: 700 }}>Особисті дані</Box>
        <RequiredFieldsNote />
      </Box>
      <Box sx={{ mt: 2, display: "flex", flexWrap: "wrap", gap: 2 }}>
        <Box sx={{ flex: "1 1 220px" }}>
          <FlatTextField
            placeholder="Ім'я"
            required
            value={value.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </Box>
        <Box sx={{ flex: "1 1 220px" }}>
          <FlatTextField
            placeholder="Прізвище"
            required
            value={value.lastname}
            onChange={(e) => set({ lastname: e.target.value })}
          />
        </Box>
      </Box>

      <Box sx={{ mt: 4, fontSize: 15, fontWeight: 700 }}>Контактні дані</Box>
      <Box sx={{ mt: 2, display: "flex", flexWrap: "wrap", gap: 2 }}>
        <Box sx={{ flex: "1 1 220px" }}>
          <FlatTextField
            placeholder="Номер мобільного"
            type="tel"
            required
            value={formatPhoneDisplay(value.phone)}
            onChange={(e) => set({ phone: parsePhoneDigits(e.target.value) })}
          />
        </Box>
        <Box sx={{ flex: "1 1 220px" }}>
          <FlatTextField
            placeholder="Email"
            type="email"
            value={value.email}
            onChange={(e) => set({ email: e.target.value })}
          />
        </Box>
      </Box>

      <Box sx={{ mt: 4 }}>
        <Box
          component="button"
          onClick={() => setPromoOpen((v) => !v)}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            background: "none",
            border: "none",
            cursor: "pointer",
            p: 0,
            fontFamily: "inherit",
            fontSize: 15,
            fontWeight: 700,
            color: "#161616",
          }}
        >
          Маєте промокод?
          <ExpandMoreIcon
            sx={{ fontSize: 20, transform: promoOpen ? "rotate(180deg)" : "none", transition: "transform 150ms" }}
          />
        </Box>

        {promoOpen && (
          <Box sx={{ mt: 2, maxWidth: 380 }}>
            {!auth.isLoggedIn ? (
              <Box>
                <Box sx={{ mb: 2, fontSize: 14, lineHeight: 1.5 }}>
                  Купони діють лише для зареєстрованих клієнтів. Увійдіть або створіть акаунт, щоб ввести код.
                </Box>
                <ToProductButton text="УВІЙТИ" icon={() => null} width={160} height={52} onClick={() => auth.open("loginPhone")} />
              </Box>
            ) : coupon ? (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  height: 52,
                  pl: "18px",
                  pr: "6px",
                  borderRadius: "10px",
                  backgroundColor: "#fdeff3",
                  fontSize: 14,
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <b>{coupon.code}</b> · знижка {discountText(coupon)}
                </Box>
                <IconButton aria-label="Прибрати промокод" onClick={() => onCouponChange(null)}>
                  <CloseIcon sx={{ fontSize: 20 }} />
                </IconButton>
              </Box>
            ) : (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <FlatTextField
                  placeholder="Промокод"
                  value={value.promoCode}
                  onChange={(e) => {
                    setPromoError(null);
                    set({ promoCode: e.target.value });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && code && !isChecking) applyCoupon();
                  }}
                />
                <ToProductButton
                  text="ЗАСТОСУВАТИ"
                  icon={() => null}
                  width={130}
                  height={52}
                  onClick={applyCoupon}
                  disabled={!code || isChecking}
                />
              </Box>
            )}
            {promoError && (
              <Box role="alert" sx={{ mt: 1, color: "#e53935", fontSize: 13 }}>
                {promoError}
              </Box>
            )}
          </Box>
        )}
      </Box>

      <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 5 }}>
        <ToProductButton text="ДАЛІ" width={200} onClick={handleNext} disabled={!valid || isChecking} />
      </Box>
    </Box>
  );
}
