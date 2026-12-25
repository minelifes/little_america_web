import { useState } from "react";
import Box from "@mui/material/Box";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import CheckIcon from "@mui/icons-material/Check";
import FlatTextField from "../common/FlatTextField";
import PlaceFields, { CheckOption, isPlaceValid } from "../order/PlaceFields";
import SettingsTextLink from "./SettingsTextLink";
import { useSaveAddress } from "../../api/hooks";
import { apiErrorText } from "../../api/errors";
import { addressForm, addressRequest } from "../../order/addresses";
import type { AddressForm } from "../../order/addresses";
import { NOVA_POST_ID, UKR_POST_ID } from "../../order/deliveryMethods";
import { formatPhoneDisplay, parsePhoneDigits } from "../../order/phone";
import type { ClientAddress } from "../../api/types";

/** A new address without `address`. */
export default function AddressEditor({ address, onClose }: { address?: ClientAddress; onClose: () => void }) {
  const [form, setForm] = useState<AddressForm>(() => addressForm(address));
  const [error, setError] = useState<string | null>(null);
  const save = useSaveAddress();
  const set = (patch: Partial<AddressForm>) => setForm((f) => ({ ...f, ...patch }));
  const place = { ...form, npCity: form.npCity ?? null, npWarehouse: form.npWarehouse ?? null };
  const valid =
    isPlaceValid(form.deliveryService, place) &&
    (!form.forOther || (form.name.trim() !== "" && form.lastname.trim() !== "" && form.phone.length === 9));

  const submit = async () => {
    setError(null);
    try {
      await save.mutateAsync({ address: addressRequest(form), id: address?.id });
      onClose();
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося зберегти адресу. Спробуйте ще раз."));
    }
  };

  return (
    <Box sx={{ maxWidth: 640, display: "grid", gap: 2 }}>
      <Box sx={{ fontSize: 15, fontWeight: 700 }}>{address ? "Редагування адреси" : "Нова адреса"}</Box>
      <FlatTextField
        placeholder="Назва, наприклад «Дім» (необов’язково)"
        value={form.title}
        inputProps={{ maxLength: 60 }}
        onChange={(e) => set({ title: e.target.value })}
      />
      <Select
        value={String(form.deliveryService)}
        onChange={(e) => set({ deliveryService: Number(e.target.value) })}
        inputProps={{ "aria-label": "Спосіб доставки" }}
        sx={{
          height: 52,
          borderRadius: "10px",
          backgroundColor: "rgba(0,0,0,0.03)",
          fontSize: 14,
          "& .MuiOutlinedInput-notchedOutline": { border: "none" },
        }}
      >
        <MenuItem value={String(NOVA_POST_ID)}>Нова Пошта</MenuItem>
        <MenuItem value={String(UKR_POST_ID)}>Укрпошта</MenuItem>
      </Select>
      <Box sx={{ mt: -3 }}>
        <PlaceFields methodId={form.deliveryService} value={place} onChange={set} />
      </Box>
      <CheckOption label="Отримувач — інша людина" checked={form.forOther} onClick={() => set({ forOther: !form.forOther })} />
      {form.forOther && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
          <Box sx={{ flex: "1 1 200px" }}>
            <FlatTextField placeholder="Ім'я" required value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </Box>
          <Box sx={{ flex: "1 1 200px" }}>
            <FlatTextField
              placeholder="Прізвище"
              required
              value={form.lastname}
              onChange={(e) => set({ lastname: e.target.value })}
            />
          </Box>
          <Box sx={{ flex: "1 1 200px" }}>
            <FlatTextField
              placeholder="Номер мобільного"
              type="tel"
              required
              value={formatPhoneDisplay(form.phone)}
              onChange={(e) => set({ phone: parsePhoneDigits(e.target.value) })}
            />
          </Box>
        </Box>
      )}
      {/* The main one stops being main when another one becomes it. */}
      {!address?.main && (
        <CheckOption label="Зробити основною" checked={form.main} onClick={() => set({ main: !form.main })} />
      )}
      {error && (
        <Box role="alert" sx={{ color: "#e53935", fontSize: 13 }}>
          {error}
        </Box>
      )}
      <Box sx={{ mt: 1, display: "flex", gap: 4 }}>
        <SettingsTextLink text="СКАСУВАТИ" color="#e53935" onClick={onClose} />
        <SettingsTextLink
          text="ЗБЕРЕГТИ"
          icon={<CheckIcon sx={{ fontSize: 16 }} />}
          onClick={submit}
          disabled={!valid || save.isPending}
        />
      </Box>
    </Box>
  );
}
