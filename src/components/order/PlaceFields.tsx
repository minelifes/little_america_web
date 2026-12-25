import { useState } from "react";
import Box from "@mui/material/Box";
import Autocomplete from "@mui/material/Autocomplete";
import CircularProgress from "@mui/material/CircularProgress";
import CheckIcon from "@mui/icons-material/Check";
import FlatTextField from "../common/FlatTextField";
import { useCitySearch, useWarehouses } from "../../api/hooks";
import { NOVA_POST_ID, UKR_POST_ID } from "../../order/deliveryMethods";
import { colors } from "../../theme/theme";
import type { NPCityInfo, NPWarehouse } from "../../api/types";

export interface PlaceData {
  npCity: NPCityInfo | null;
  npWarehouse: NPWarehouse | null;
  ukrpostIndex: string;
  ukrpostArea: string;
  ukrpostDistrict: string;
  ukrpostCity: string;
}

export function isPlaceValid(methodId: number | null, data: PlaceData): boolean {
  if (methodId === NOVA_POST_ID) return data.npCity !== null && data.npWarehouse !== null;
  if (methodId === UKR_POST_ID) {
    return data.ukrpostIndex.trim().length > 0 && data.ukrpostArea.trim().length > 2 && data.ukrpostCity.trim().length > 2;
  }
  return false;
}

/** The branch of Nova Poshta or the address of Ukrposhta. */
export default function PlaceFields({
  methodId,
  value,
  onChange,
}: {
  methodId: number | null;
  value: PlaceData;
  onChange: (patch: Partial<PlaceData>) => void;
}) {
  if (methodId === NOVA_POST_ID) {
    return (
      <NovaPostFields
        city={value.npCity}
        warehouse={value.npWarehouse}
        onCityChange={(npCity) => onChange({ npCity, npWarehouse: null })}
        onWarehouseChange={(npWarehouse) => onChange({ npWarehouse })}
      />
    );
  }
  if (methodId !== UKR_POST_ID) return null;
  return (
    <Box sx={{ mt: 3, display: "flex", flexWrap: "wrap", gap: 2, maxWidth: 640 }}>
      <Box sx={{ flex: "1 1 140px" }}>
        <FlatTextField
          placeholder="Індекс"
          required
          value={value.ukrpostIndex}
          onChange={(e) => onChange({ ukrpostIndex: e.target.value.replace(/\D/g, "") })}
        />
      </Box>
      <Box sx={{ flex: "1 1 200px" }}>
        <FlatTextField
          placeholder="Область"
          required
          value={value.ukrpostArea}
          onChange={(e) => onChange({ ukrpostArea: e.target.value })}
        />
      </Box>
      <Box sx={{ flex: "1 1 200px" }}>
        <FlatTextField
          placeholder="Район"
          value={value.ukrpostDistrict}
          onChange={(e) => onChange({ ukrpostDistrict: e.target.value })}
        />
      </Box>
      <Box sx={{ flex: "1 1 200px" }}>
        <FlatTextField
          placeholder="Місто/СМТ/Село"
          required
          value={value.ukrpostCity}
          onChange={(e) => onChange({ ukrpostCity: e.target.value })}
        />
      </Box>
    </Box>
  );
}

export function CheckOption({
  label,
  checked,
  onClick,
}: {
  label: string;
  checked: boolean;
  onClick: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onClick}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: "12px",
        background: "none",
        border: "none",
        cursor: "pointer",
        p: 0,
        fontFamily: "inherit",
        width: "fit-content",
        textAlign: "left",
      }}
    >
      <Box
        sx={{
          width: 20,
          height: 20,
          borderRadius: "4px",
          border: `1.5px solid ${checked ? colors.mainColor : "rgba(0,0,0,0.3)"}`,
          backgroundColor: checked ? colors.mainColor : "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {checked && <CheckIcon sx={{ fontSize: 14, color: "#ffffff" }} />}
      </Box>
      <Box component="span" sx={{ fontSize: 14 }}>
        {label}
      </Box>
    </Box>
  );
}

function NovaPostFields({
  city,
  warehouse,
  onCityChange,
  onWarehouseChange,
}: {
  city: NPCityInfo | null;
  warehouse: NPWarehouse | null;
  onCityChange: (city: NPCityInfo | null) => void;
  onWarehouseChange: (warehouse: NPWarehouse | null) => void;
}) {
  return (
    <Box sx={{ mt: 3, display: "flex", flexWrap: "wrap", gap: 2, maxWidth: 640 }}>
      <Box sx={{ flex: "1 1 260px" }}>
        <CitySelect value={city} onChange={onCityChange} />
      </Box>
      {city && (
        <Box sx={{ flex: "1 1 260px" }}>
          <WarehouseSelect cityRef={city.npDeliveryCity} value={warehouse} onChange={onWarehouseChange} />
        </Box>
      )}
    </Box>
  );
}

// Ported from np_delivery_city_select.dart — live search, min 3 characters.
function CitySelect({ value, onChange }: { value: NPCityInfo | null; onChange: (city: NPCityInfo | null) => void }) {
  const [inputValue, setInputValue] = useState("");
  const { data, isFetching } = useCitySearch(inputValue);

  return (
    <Autocomplete
      options={data ?? []}
      value={value}
      onChange={(_, v) => onChange(v)}
      inputValue={inputValue}
      onInputChange={(_, v) => setInputValue(v)}
      getOptionLabel={(c) => c.title}
      isOptionEqualToValue={(a, b) => a.npRef === b.npRef}
      loading={isFetching}
      noOptionsText={
        inputValue.trim().length < 3
          ? "Місто (введіть декілька літер для пошуку)"
          : "Нічого не знайдено, спробуйте щось ввести, або змінити запит."
      }
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          <Box>
            <Box sx={{ fontSize: 14 }}>{option.title}</Box>
            <Box sx={{ fontSize: 12, color: colors.additionalTextColor2 }}>{option.area}</Box>
          </Box>
        </li>
      )}
      renderInput={(params) => (
        <Box ref={params.slotProps.input.ref} sx={{ position: "relative" }}>
          <FlatTextField
            placeholder="Оберіть місто"
            required
            inputProps={params.slotProps.htmlInput}
            endAdornment={isFetching ? <CircularProgress size={16} /> : undefined}
          />
        </Box>
      )}
    />
  );
}

// Ported from np_delivery_warehouse_select.dart — full list loads per city,
// then filtered client-side as the user types (not a live search).
function WarehouseSelect({
  cityRef,
  value,
  onChange,
}: {
  cityRef: string;
  value: NPWarehouse | null;
  onChange: (warehouse: NPWarehouse | null) => void;
}) {
  const [inputValue, setInputValue] = useState("");
  const { data, isFetching } = useWarehouses(cityRef);

  const warehouseSubtitle = (w: NPWarehouse) =>
    w.typeOfWarehouse === "f9316480-5f2d-425d-bc2c-ac7cd29decf0" ? "Поштомат" : "Відділення";

  return (
    <Autocomplete
      options={data ?? []}
      value={value}
      onChange={(_, v) => onChange(v)}
      inputValue={inputValue}
      onInputChange={(_, v) => setInputValue(v)}
      getOptionLabel={(w) => w.title}
      isOptionEqualToValue={(a, b) => a.ref === b.ref}
      loading={isFetching}
      noOptionsText="Нічого не знайдено, спробуйте щось ввести, або змінити запит."
      renderOption={(props, option) => (
        <li {...props} key={option.id}>
          <Box>
            <Box sx={{ fontSize: 14 }}>{option.title}</Box>
            <Box sx={{ fontSize: 12, color: colors.additionalTextColor2 }}>{warehouseSubtitle(option)}</Box>
          </Box>
        </li>
      )}
      renderInput={(params) => (
        <Box ref={params.slotProps.input.ref} sx={{ position: "relative" }}>
          <FlatTextField
            placeholder="Оберіть Склад/поштомат"
            required
            inputProps={params.slotProps.htmlInput}
            endAdornment={isFetching ? <CircularProgress size={16} /> : undefined}
          />
        </Box>
      )}
    />
  );
}
