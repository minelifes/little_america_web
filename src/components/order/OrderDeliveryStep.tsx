import Box from "@mui/material/Box";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import CircularProgress from "@mui/material/CircularProgress";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import type { SelectChangeEvent } from "@mui/material/Select";
import FlatTextField from "../common/FlatTextField";
import PaymentOption, { CardIcon, CashIcon, ParcelBadge, PaymentLogos, StoreBadge } from "./PaymentOption";
import RequiredFieldsNote from "./RequiredFieldsNote";
import ToProductButton from "../common/ToProductButton";
import AddressCard, { AddressOption } from "./AddressCard";
import PlaceFields, { CheckOption, isPlaceValid } from "./PlaceFields";
import type { PlaceData } from "./PlaceFields";
import { useWarehouses } from "../../api/hooks";
import { isBranchClosed, savesAddress } from "../../order/addresses";
import {
  CASH_ON_DELIVERY_NOTE,
  canPayOnReceipt,
  DELIVERY_METHODS,
  isCashOnDelivery,
  keptPayment,
  NOVA_POST_ID,
  paymentFor,
  SELF_PICKUP_ID,
  UKR_POST_ID,
} from "../../order/deliveryMethods";
import { estimateDeliveryFee } from "../../order/deliveryFee";
import { colors } from "../../theme/theme";
import type { ClientAddress, PaymentMethod } from "../../api/types";

export interface DeliveryData extends PlaceData {
  methodId: number | null;
  /** One of "Мої адреси". Then the fields of the place are empty. */
  addressId: string | null;
  /** Null until the client touches the checkbox, see savesAddress. */
  saveAddress: boolean | null;
  addressTitle: string;
  /** Null until the client chooses, see paymentFor. */
  paymentMethod: PaymentMethod | null;
  /** The client has questions, whatever the payment is. */
  contactRequested: boolean;
}

const emptyPlace: PlaceData = {
  npCity: null,
  npWarehouse: null,
  ukrpostIndex: "",
  ukrpostArea: "",
  ukrpostDistrict: "",
  ukrpostCity: "",
};

export const emptyDeliveryData: DeliveryData = {
  ...emptyPlace,
  methodId: null,
  addressId: null,
  saveAddress: null,
  addressTitle: "",
  paymentMethod: null,
  contactRequested: false,
};

// Ported from OrderAddress.isAllDataPassed() in order_address.dart.
export const isDeliveryDataValid = (data: DeliveryData): boolean =>
  data.methodId === SELF_PICKUP_ID || isPlaceValid(data.methodId, data);

interface OrderDeliveryStepProps {
  value: DeliveryData;
  onChange: (value: DeliveryData) => void;
  isLoggedIn: boolean;
  /** Undefined while they load and when they could not be loaded. */
  savedAddresses: ClientAddress[] | undefined;
  onBack: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  /** Everything is taken for bonuses or covered by certificates. */
  nothingToPay?: boolean;
}

// Ported from lib/resources/pages/order_page/widgets/order_address.dart +
// np_delivery_select.dart / np_delivery_city_select.dart / np_delivery_warehouse_select.dart
// / ukrpost_fields.dart. The "Спосіб оплати" section has no Dart source
// equivalent at all (see DeliveryData.paymentMethod above) — designed fresh
// to match the target screenshots.
export default function OrderDeliveryStep({
  value,
  onChange,
  isLoggedIn,
  savedAddresses,
  onBack,
  onSubmit,
  isSubmitting,
  nothingToPay = false,
}: OrderDeliveryStepProps) {
  const set = (patch: Partial<DeliveryData>) => onChange({ ...value, ...patch });
  const addresses = savedAddresses ?? [];
  const picked = addresses.find((a) => a.id === value.addressId);
  const { data: branches } = useWarehouses(picked?.npCity?.npDeliveryCity);
  const isClosed = isBranchClosed(picked, branches);
  const saves = savesAddress(value.saveAddress, savedAddresses);
  const valid = picked ? !isClosed : isDeliveryDataValid(value);
  const payment = paymentFor(value.methodId, value.paymentMethod);

  const setPlace = (methodId: number | null, addressId: string | null) =>
    set({ ...emptyPlace, methodId, addressId, paymentMethod: keptPayment(value.methodId, methodId, value.paymentMethod) });

  const handleMethodChange = (e: SelectChangeEvent<string>) => setPlace(Number(e.target.value), null);

  return (
    <Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Box sx={{ fontSize: 15, fontWeight: 700 }}>Доставка</Box>
        <RequiredFieldsNote />
      </Box>

      {addresses.length > 0 && (
        <Box role="radiogroup" aria-label="Мої адреси" sx={{ mt: 2, maxWidth: 780, display: "grid", gap: "12px" }}>
          {addresses.map((address) => (
            <AddressCard
              key={address.id}
              address={address}
              checked={picked?.id === address.id}
              onClick={() => setPlace(address.deliveryService, address.id)}
            />
          ))}
          <AddressOption
            title="Інша адреса або самовивіз"
            checked={!picked}
            onClick={() => picked && setPlace(null, null)}
          />
        </Box>
      )}
      {isClosed && (
        <Box role="alert" sx={{ mt: 2, color: "#e53935", fontSize: 13 }}>
          Це відділення Нової Пошти більше не працює. Оберіть іншу адресу.
        </Box>
      )}

      {!picked && (
        <>
          <Box sx={{ mt: 2, maxWidth: 420 }}>
            <Select
              value={value.methodId === null ? "" : String(value.methodId)}
              onChange={handleMethodChange}
              displayEmpty
              fullWidth
              sx={{
                height: 52,
                borderRadius: "10px",
                backgroundColor: "rgba(0,0,0,0.03)",
                fontSize: 14,
                "& .MuiOutlinedInput-notchedOutline": { border: "none" },
              }}
            >
              <MenuItem value="" disabled>
                Оберіть спосіб доставки
              </MenuItem>
              {DELIVERY_METHODS.map((m) => (
                <MenuItem key={m.id} value={String(m.id)}>
                  {m.name}
                  {m.id === NOVA_POST_ID && ` (від ${estimateDeliveryFee(NOVA_POST_ID)} ₴)`}
                </MenuItem>
              ))}
            </Select>
          </Box>

          <PlaceFields methodId={value.methodId} value={value} onChange={(patch) => set({ ...patch, addressId: null })} />

          {isLoggedIn && (value.methodId === NOVA_POST_ID || value.methodId === UKR_POST_ID) && (
            <Box sx={{ mt: 2, maxWidth: 420, display: "grid", gap: 2 }}>
              <CheckOption label="Зберегти в «Мої адреси»" checked={saves} onClick={() => set({ saveAddress: !saves })} />
              {saves && (
                <FlatTextField
                  placeholder="Назва, наприклад «Дім» (необов’язково)"
                  value={value.addressTitle}
                  inputProps={{ maxLength: 60 }}
                  onChange={(e) => set({ addressTitle: e.target.value })}
                />
              )}
            </Box>
          )}
        </>
      )}

      {/* Names and rows follow the brandbook of the bank: a shop with one acquirer names the way to pay, not the bank.
          https://monobank.ua/knowledge-base/acquiring/online/brandbook */}
      {!nothingToPay && (
        <>
          <Box id="payment-title" sx={{ mt: 5, fontSize: 15, fontWeight: 700 }}>
            Спосіб оплати
          </Box>
          <Box role="radiogroup" aria-labelledby="payment-title" sx={{ mt: 2, maxWidth: 780, display: "grid", gap: "12px" }}>
            {value.methodId === SELF_PICKUP_ID && (
              <PaymentOption
                title="Оплата в магазині"
                subtitle="Готівкою або карткою, коли забиратимете замовлення"
                icon={<CashIcon />}
                trailing={<StoreBadge />}
                compact
                checked={payment === "ON_RECEIPT"}
                onClick={() => set({ paymentMethod: "ON_RECEIPT" })}
              />
            )}
            <PaymentOption
              title="Онлайн-оплата карткою, Google Pay або Apple Pay"
              subtitle="Безпечна оплата на сайті"
              note={canPayOnReceipt(value.methodId) ? undefined : "Укрпоштою відправляємо лише з повною передоплатою."}
              icon={<CardIcon />}
              trailing={<PaymentLogos />}
              checked={payment === "ONLINE"}
              onClick={() => set({ paymentMethod: "ONLINE" })}
            />
            {canPayOnReceipt(value.methodId) && value.methodId !== SELF_PICKUP_ID && (
              <PaymentOption
                title="Накладений платіж"
                subtitle="Оплата готівкою або карткою у відділенні"
                note={isCashOnDelivery(value.methodId, payment) ? CASH_ON_DELIVERY_NOTE : undefined}
                icon={<CashIcon />}
                trailing={<ParcelBadge />}
                compact
                checked={payment === "ON_RECEIPT"}
                onClick={() => set({ paymentMethod: "ON_RECEIPT" })}
              />
            )}
          </Box>
        </>
      )}

      <Box sx={{ mt: 5, fontSize: 15, fontWeight: 700 }}>Маєте питання?</Box>
      <Box sx={{ mt: 2 }}>
        <CheckOption
          label="Зв’яжіться зі мною, маю додаткові питання (необов’язково)"
          checked={value.contactRequested}
          onClick={() => set({ contactRequested: !value.contactRequested })}
        />
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2, mt: 5 }}>
        <Box
          component="button"
          onClick={onBack}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            background: "none",
            border: "none",
            cursor: "pointer",
            fontFamily: "inherit",
            fontSize: 13,
            fontWeight: 700,
            color: colors.mainTextColor,
          }}
        >
          <ChevronLeftIcon sx={{ fontSize: 18 }} />
          ПОВЕРНУТИСЬ
        </Box>

        {isSubmitting ? (
          <CircularProgress size={28} sx={{ color: colors.mainTextColor }} />
        ) : (
          <ToProductButton text={payment === "ONLINE" && !nothingToPay ? "ПЕРЕЙТИ ДО ОПЛАТИ" : "ОФОРМИТИ ЗАМОВЛЕННЯ"} width={260} onClick={onSubmit} disabled={!valid} />
        )}
      </Box>
    </Box>
  );
}
