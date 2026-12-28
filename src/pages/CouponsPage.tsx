import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import AccountPageLayout from "../components/account/AccountPageLayout";
import CouponDialog from "../components/coupons/CouponDialog";
import CouponTicket from "../components/coupons/CouponTicket";
import ToProductButton from "../components/common/ToProductButton";
import { useMyCoupons } from "../api/hooks";
import { apiErrorText } from "../api/errors";
import { colors } from "../theme/theme";
import type { Coupon } from "../api/types";

export default function CouponsPage() {
  const { data, isLoading, error, refetch } = useMyCoupons();
  const [showUsed, setShowUsed] = useState(false);
  const [opened, setOpened] = useState<Coupon | null>(null);

  const coupons = (showUsed ? data?.used : data?.available) ?? [];
  const tabs = [
    { label: data ? `Доступні (${data.available.length})` : "Доступні", used: false },
    { label: "Використані", used: true },
  ];

  return (
    <AccountPageLayout active="coupons">
      <Box sx={{ fontSize: 18, fontWeight: 600, mb: 3 }}>Мої купони</Box>

      <Box
        role="tablist"
        sx={{ display: "flex", maxWidth: 520, mb: 3, borderRadius: "14px", backgroundColor: "#f0f1f3" }}
      >
        {tabs.map(({ label, used }) => (
          <Box
            key={label}
            component="button"
            type="button"
            role="tab"
            aria-selected={used === showUsed}
            onClick={() => setShowUsed(used)}
            sx={{
              flex: 1,
              py: "13px",
              border: "none",
              borderRadius: "14px",
              backgroundColor: used === showUsed ? "#dc5682" : "transparent",
              color: used === showUsed ? "#ffffff" : colors.mainTextColor,
              fontFamily: "inherit",
              fontSize: 14,
              fontWeight: used === showUsed ? 700 : 400,
              cursor: "pointer",
              transition: "background-color 200ms ease",
            }}
          >
            {label}
          </Box>
        ))}
      </Box>

      <Box sx={{ maxWidth: 520, display: "flex", flexDirection: "column", gap: 2 }}>
        {isLoading &&
          [0, 1].map((i) => (
            <Skeleton key={i} variant="rounded" sx={{ width: "100%", height: "auto", aspectRatio: "2.95", borderRadius: "20px" }} />
          ))}

        {error && !data && (
          <Box>
            <Box sx={{ mb: 2, fontSize: 14, color: colors.additionalTextColor }}>
              {apiErrorText(error, "Не вдалося завантажити купони.")}
            </Box>
            <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} onClick={() => refetch()} />
          </Box>
        )}

        {data && coupons.length === 0 && (
          <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>
            {showUsed ? "Використаних купонів немає." : "Купонів поки немає."}
          </Box>
        )}

        {coupons.map((coupon) => (
          <CouponTicket key={coupon.id} coupon={coupon} onClick={showUsed ? undefined : () => setOpened(coupon)} />
        ))}

        {data && !showUsed && (
          <Box sx={{ mt: 1, p: "20px", display: "flex", gap: "14px", borderRadius: "16px", backgroundColor: "#f7f7f8" }}>
            <InfoOutlinedIcon sx={{ fontSize: 24 }} />
            <Box>
              <Box sx={{ fontSize: 15, fontWeight: 700 }}>Як використовувати купон?</Box>
              <Box sx={{ mt: "6px", fontSize: 13, lineHeight: 1.5, color: colors.additionalTextColor }}>
                Купони діють для зареєстрованих клієнтів. Покажіть штрихкод на касі в магазині або виберіть купон у кошику. В одному замовленні можна використати кілька різних купонів.
              </Box>
            </Box>
          </Box>
        )}
      </Box>

      {opened && <CouponDialog coupon={opened} onClose={() => setOpened(null)} />}
    </AccountPageLayout>
  );
}
