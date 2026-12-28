import Box from "@mui/material/Box";
import CartCertificates from "../certificates/CartCertificates";
import CartCoupons from "../coupons/CartCoupons";
import FlatTextField from "../common/FlatTextField";
import RequiredFieldsNote from "./RequiredFieldsNote";
import ToProductButton from "../common/ToProductButton";
import { formatPhoneDisplay, parsePhoneDigits } from "../../order/phone";

export interface PersonalData {
  name: string;
  lastname: string;
  /** Raw 9-digit national number, no leading 0/country code/spaces — see order/phone.ts. Matches Dart's 9-digit phone field. */
  phone: string;
  email: string;
}

export const emptyPersonalData: PersonalData = { name: "", lastname: "", phone: "", email: "" };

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
}

// Ported from lib/resources/pages/order_page/widgets/order_user_data.dart —
// fields/validation rules match exactly (name/lastname length>2, phone===9
// digits, email valid-or-empty). The coupons are new UI, the Dart field was
// never finished.
export default function OrderUserDataStep({
  value,
  onChange,
  onNext,
}: OrderUserDataStepProps) {
  const set = (patch: Partial<PersonalData>) => onChange({ ...value, ...patch });
  const valid = isPersonalDataValid(value);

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

      <Box sx={{ mt: 4, maxWidth: 380, display: "flex", flexDirection: "column", gap: 1 }}>
        <CartCoupons />
        <CartCertificates />
      </Box>

      <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 5 }}>
        <ToProductButton text="ДАЛІ" width={200} onClick={onNext} disabled={!valid} />
      </Box>
    </Box>
  );
}
