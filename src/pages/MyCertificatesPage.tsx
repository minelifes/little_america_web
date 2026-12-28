import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { Link } from "react-router-dom";
import AccountPageLayout from "../components/account/AccountPageLayout";
import { CertificateFront } from "../components/certificates/CertificateView";
import SendCertificateDialog from "../components/certificates/SendCertificateDialog";
import ToProductButton from "../components/common/ToProductButton";
import { apiErrorText } from "../api/errors";
import { useMyCertificates } from "../api/hooks";
import type { CertificateSale } from "../api/types";
import { formatDay } from "../coupons/coupon";
import { ROUTES } from "../routes";
import { colors } from "../theme/theme";

function status(sale: CertificateSale): string {
  if (sale.blocked) return "Кошти повернено, не діє";
  if (sale.used) return sale.usedAt ? `Використаний ${formatDay(sale.usedAt)}` : "Використаний";
  return "Не використаний";
}

/** What the client bought. They see whether it is used, and can send it again, but not pay with it for their own order. */
export default function MyCertificatesPage() {
  const { data: sales, isLoading, error, refetch } = useMyCertificates();
  const [sending, setSending] = useState<CertificateSale | null>(null);

  return (
    <AccountPageLayout active="certificates">
      <Box sx={{ fontSize: 18, fontWeight: 600, mb: 3 }}>Мої сертифікати</Box>
      <Box sx={{ maxWidth: 560, display: "flex", flexDirection: "column", gap: 2 }}>
        {isLoading && [0, 1].map((i) => <Skeleton key={i} variant="rounded" height={148} sx={{ borderRadius: "18px" }} />)}
        {error && !sales && (
          <Box>
            <Box sx={{ mb: 2, fontSize: 14, color: colors.additionalTextColor }}>
              {apiErrorText(error, "Не вдалося завантажити сертифікати.")}
            </Box>
            <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} onClick={() => refetch()} />
          </Box>
        )}
        {sales?.length === 0 && (
          <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>Ви ще не купували сертифікатів.</Box>
        )}
        {sales?.map((sale) => {
          const works = !sale.used && !sale.blocked;
          return (
            <Box key={sale.id} sx={{ display: "flex", alignItems: "center", gap: 2, p: 2, border: "1px solid rgba(0,0,0,0.1)", borderRadius: "18px" }}>
              <Box component={Link} to={`${ROUTES.certificate}${sale.id}`} aria-hidden tabIndex={-1} sx={{ width: 72, flexShrink: 0, opacity: works ? 1 : 0.5 }}>
                <CertificateFront sum={sale.sum} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.6, overflowWrap: "anywhere" }}>
                <Box component={Link} to={`${ROUTES.certificate}${sale.id}`} sx={{ fontSize: 16, fontWeight: 700, color: "inherit", textDecoration: "none" }}>
                  {sale.sum} грн
                </Box>
                <Box sx={{ color: works ? "#2e8b47" : colors.additionalTextColor }}>{status(sale)}</Box>
                <Box>№ {sale.number}</Box>
                {sale.sent && <Box sx={{ color: colors.additionalTextColor }}>Надіслано: {sale.recipientEmail ?? sale.email}</Box>}
                {works && sale.sendsLeft > 0 && (
                  <Box
                    component="button"
                    type="button"
                    onClick={() => setSending(sale)}
                    sx={{ minHeight: 36, p: 0, border: "none", background: "none", color: "#b7446f", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                  >
                    Надіслати ще раз
                  </Box>
                )}
              </Box>
            </Box>
          );
        })}
        <Box sx={{ mt: 1 }}>
          <ToProductButton text="КУПИТИ СЕРТИФІКАТ" to={ROUTES.certificates} />
        </Box>
      </Box>
      {sending && <SendCertificateDialog sale={sending} onClose={() => setSending(null)} />}
    </AccountPageLayout>
  );
}
