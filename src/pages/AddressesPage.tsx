import { useState } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import AccountPageLayout from "../components/account/AccountPageLayout";
import AddressEditor from "../components/account/AddressEditor";
import SettingsTextLink from "../components/account/SettingsTextLink";
import { AddressText } from "../components/order/AddressCard";
import ToProductButton from "../components/common/ToProductButton";
import { useAddresses, useRemoveAddress } from "../api/hooks";
import { apiErrorText } from "../api/errors";
import { MAX_ADDRESSES } from "../order/addresses";
import type { ClientAddress } from "../api/types";

export default function AddressesPage() {
  return (
    <AccountPageLayout active="addresses">
      <Box sx={{ fontSize: 18, fontWeight: 600, mb: 3 }}>Мої адреси</Box>
      <Addresses />
    </AccountPageLayout>
  );
}

function Addresses() {
  const { data, isError, refetch } = useAddresses();
  // "new", or the id of the one that is edited.
  const [editing, setEditing] = useState<string | null>(null);

  if (!data) {
    return isError ? (
      <Box role="alert" sx={{ fontSize: 14, display: "grid", gap: 2, justifyItems: "start" }}>
        Не вдалося завантажити адреси.
        <SettingsTextLink text="СПРОБУВАТИ ЩЕ РАЗ" onClick={() => refetch()} />
      </Box>
    ) : (
      <CircularProgress size={28} thickness={4} />
    );
  }
  const close = () => setEditing(null);
  if (editing !== null) return <AddressEditor address={data.find((a) => a.id === editing)} onClose={close} />;
  return (
    <Box sx={{ maxWidth: 780, display: "grid", gap: 2 }}>
      {data.length === 0 && (
        <Box sx={{ fontSize: 14, lineHeight: 1.5 }}>
          Тут будуть адреси доставки. Збережіть їх, щоб не вводити щоразу під час оформлення замовлення.
        </Box>
      )}
      {data.map((address) => (
        <AddressRow key={address.id} address={address} onEdit={() => setEditing(address.id)} />
      ))}
      {data.length < MAX_ADDRESSES ? (
        <Box sx={{ mt: 1 }}>
          <ToProductButton text="ДОДАТИ АДРЕСУ" icon={() => null} width={200} height={48} onClick={() => setEditing("new")} />
        </Box>
      ) : (
        <Box sx={{ fontSize: 13 }}>Можна зберегти до {MAX_ADDRESSES} адрес.</Box>
      )}
    </Box>
  );
}

function AddressRow({ address, onEdit }: { address: ClientAddress; onEdit: () => void }) {
  const remove = useRemoveAddress();
  const [isAsking, setIsAsking] = useState(false);
  return (
    <Box sx={{ p: 2, borderRadius: "10px", backgroundColor: "rgba(0,0,0,0.03)" }}>
      <AddressText address={address} />
      <Box sx={{ mt: 2, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 3 }}>
        {isAsking ? (
          <>
            <Box sx={{ fontSize: 13 }}>Видалити цю адресу?</Box>
            <SettingsTextLink
              text="ТАК, ВИДАЛИТИ"
              color="#e53935"
              disabled={remove.isPending}
              onClick={() => remove.mutate(address.id)}
            />
            <SettingsTextLink text="НІ" onClick={() => setIsAsking(false)} />
          </>
        ) : (
          <>
            <SettingsTextLink text="РЕДАГУВАТИ" onClick={onEdit} />
            <SettingsTextLink text="ВИДАЛИТИ" color="#e53935" onClick={() => setIsAsking(true)} />
          </>
        )}
      </Box>
      {remove.isError && (
        <Box role="alert" sx={{ mt: 1, color: "#e53935", fontSize: 13 }}>
          {apiErrorText(remove.error, "Не вдалося видалити адресу. Спробуйте ще раз.")}
        </Box>
      )}
    </Box>
  );
}
