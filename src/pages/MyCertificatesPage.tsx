import { useState } from "react";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { Link } from "react-router-dom";
import AccountPageLayout from "../components/account/AccountPageLayout";
import { CertificateFront } from "../components/certificates/CertificateView";
import SendCertificateDialog from "../components/certificates/SendCertificateDialog";
import ToProductButton from "../components/common/ToProductButton";
import { apiErrorText } from "../api/errors";
import { useMyCertificates, useReceivedCertificates } from "../api/hooks";
import type { CertificateSale, ReceivedCertificate } from "../api/types";
import { downloadReceivedPdf } from "../certificates/downloadPdf";
import { formatDay } from "../coupons/coupon";
import { ROUTES } from "../routes";
import { colors } from "../theme/theme";

function status(sale: CertificateSale | ReceivedCertificate): string {
  if (sale.blocked) return "Кошти повернено, не діє";
  if (sale.used) return sale.usedAt ? `Використаний ${formatDay(sale.usedAt)}` : "Використаний";
  return "Не використаний";
}

const card = { display: "flex", alignItems: "center", gap: 2, p: 2, border: "1px solid rgba(0,0,0,0.1)", borderRadius: "18px" };
const action = {
  minHeight: 36,
  p: 0,
  border: "none",
  background: "none",
  color: "#b7446f",
  fontFamily: "inherit",
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
};

/** A gift from somebody else: the client pays with its number in the cart or shows it in the store. */
function ReceivedCard({ gift }: { gift: ReceivedCertificate }) {
  const [failed, setFailed] = useState(false);
  const works = !gift.used && !gift.blocked;

  const download = async () => {
    setFailed(false);
    try {
      await downloadReceivedPdf(gift.number);
    } catch {
      setFailed(true);
    }
  };

  return (
    <Box sx={card}>
      <Box aria-hidden sx={{ width: 72, flexShrink: 0, opacity: works ? 1 : 0.5 }}>
        <CertificateFront sum={gift.sum} greeting={gift.greeting} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, fontSize: 14, lineHeight: 1.6, overflowWrap: "anywhere" }}>
        <Box sx={{ fontSize: 16, fontWeight: 700 }}>{gift.sum} грн</Box>
        <Box sx={{ color: works ? "#2e8b47" : colors.additionalTextColor }}>{status(gift)}</Box>
        <Box>№ {gift.number}</Box>
        <Box sx={{ color: colors.additionalTextColor }}>Від кого: {gift.from}</Box>
        {works && (
          <Box component="button" type="button" onClick={() => void download()} sx={action}>
            Завантажити PDF
          </Box>
        )}
        {failed && (
          <Box role="alert" sx={{ color: "#e53935", fontSize: 13 }}>
            Не вдалося завантажити PDF. Спробуйте ще раз.
          </Box>
        )}
      </Box>
    </Box>
  );
}

const sectionTitle = { m: 0, mt: 1, fontSize: 15, fontWeight: 700 };

/**
 * What the client bought and what others gave them. Of the bought ones they see whether they are used, and can send
 * them again, but not pay with them for their own order.
 */
export default function MyCertificatesPage() {
  const bought = useMyCertificates();
  const received = useReceivedCertificates();
  const [sending, setSending] = useState<CertificateSale | null>(null);
  const sales = bought.data;
  const gifts = received.data;
  const isLoading = bought.isLoading || received.isLoading;
  const error = (!sales && bought.error) || (!gifts && received.error);
  const refetch = () => {
    if (!sales) void bought.refetch();
    if (!gifts) void received.refetch();
  };

  return (
    <AccountPageLayout active="certificates">
      <Box sx={{ fontSize: 18, fontWeight: 600, mb: 3 }}>Мої сертифікати</Box>
      <Box sx={{ maxWidth: 560, display: "flex", flexDirection: "column", gap: 2 }}>
        {isLoading && [0, 1].map((i) => <Skeleton key={i} variant="rounded" height={148} sx={{ borderRadius: "18px" }} />)}
        {!isLoading && error && (
          <Box>
            <Box sx={{ mb: 2, fontSize: 14, color: colors.additionalTextColor }}>
              {apiErrorText(error, "Не вдалося завантажити сертифікати.")}
            </Box>
            <ToProductButton text="СПРОБУВАТИ ЩЕ" icon={() => null} width={200} onClick={refetch} />
          </Box>
        )}
        {sales?.length === 0 && gifts?.length === 0 && (
          <Box sx={{ fontSize: 14, color: colors.additionalTextColor }}>У вас ще немає сертифікатів.</Box>
        )}
        {!!gifts?.length && (
          <>
            <Box component="h2" sx={sectionTitle}>
              Подаровані вам
            </Box>
            <Box sx={{ mt: -1, fontSize: 13, lineHeight: 1.5, color: colors.additionalTextColor }}>
              Додайте сертифікат у кошику або покажіть номер у магазині.
            </Box>
            {gifts.map((gift) => (
              <ReceivedCard key={gift.number} gift={gift} />
            ))}
            {!!sales?.length && (
              <Box component="h2" sx={sectionTitle}>
                Куплені вами
              </Box>
            )}
          </>
        )}
        {sales?.map((sale) => {
          const works = !sale.used && !sale.blocked;
          return (
            <Box key={sale.id} sx={card}>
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
                    sx={action}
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
