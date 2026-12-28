import { useCallback, useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import { CertificatePair } from "../components/certificates/CertificateView";
import SendCertificateDialog from "../components/certificates/SendCertificateDialog";
import ToProductButton from "../components/common/ToProductButton";
import WaitingDots from "../components/order/WaitingDots";
import { apiErrorText, errorStatus } from "../api/errors";
import { useCertificateSale } from "../api/hooks";
import { certificateApi } from "../api/services";
import type { CertificateSale } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { forgetSale, guestSales } from "../certificates/certificate";
import { downloadPdf } from "../certificates/downloadPdf";
import { formatDay } from "../coupons/coupon";
import { bankPage, canPay, PAYMENT_STATES, waitingText } from "../order/payment";
import { ROUTES } from "../routes";
import { useSeo } from "../seo/useSeo";
import { colors } from "../theme/theme";

function heading(sale: CertificateSale): string {
  if (sale.blocked) return "Кошти за сертифікат повернено";
  if (sale.used) return "Сертифікат використано";
  switch (sale.state) {
    case "UNPAID":
      return "Сертифікат очікує оплати";
    case "PROCESSING":
      return "Банк обробляє оплату";
    case "FAILED":
      return "Оплата не пройшла";
    case "PAID":
      return sale.number ? "Сертифікат готовий" : "Готуємо сертифікат";
    case "REFUNDED":
      return "Кошти за сертифікат повернено";
    case "CANCELLED":
      return "Оплату скасовано";
  }
}

function details(sale: CertificateSale): string {
  if (sale.blocked || sale.state === "REFUNDED")
    return "Сертифікат більше не діє. Гроші надійдуть на вашу картку, строк залежить від банку, який її випустив.";
  if (sale.used) return sale.usedAt ? `Ним оплатили замовлення ${formatDay(sale.usedAt)}.` : "Ним уже оплатили замовлення.";
  switch (sale.state) {
    case "UNPAID":
      return "Якщо ви щойно оплатили, сертифікат з’явиться тут сам за кілька секунд.";
    case "PROCESSING":
      return "Зазвичай це триває до хвилини. Не оплачуйте ще раз, сторінка оновиться сама.";
    case "FAILED":
      return "Сума та привітання збережені, спробуйте ще раз або іншою карткою.";
    case "PAID": {
      if (!sale.number) return "Оновіть сторінку за хвилину.";
      if (!sale.sent) return "Лист із сертифікатом надійде за кілька хвилин. PDF можна завантажити вже зараз.";
      return sale.recipientEmail ? `Надіслано на ${sale.recipientEmail}. Копія на ${sale.email}.` : `Надіслано на ${sale.email}.`;
    }
    case "CANCELLED":
      return "Ви можете купити новий сертифікат.";
  }
}

/**
 * Sends the buyer to the bank and shows the certificate after it. The bank also returns the customers of our app here
 * (`?from=app`), and they continue in the app.
 */
export default function CertificatePage() {
  const { id = "" } = useParams<{ id: string }>();
  const [params] = useSearchParams();
  const fromApp = params.get("from") === "app";
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const auth = useAuth();
  const { data: sale, error, refetch, fetchStatus } = useCertificateSale(id);
  // Reading fetchStatus renders the page after every check, so the last one stops the animation.
  const checks = queryClient.getQueryState(["certificate", id]);
  const waiting = waitingText(sale?.state, (checks?.dataUpdateCount ?? 0) + (checks?.errorUpdateCount ?? 0), fetchStatus === "paused");
  const [isOpening, setIsOpening] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useSeo({ title: "Сертифікат", noindex: true });

  const pay = useCallback(async () => {
    setIsOpening(true);
    setActionError(null);
    try {
      const url = bankPage(await certificateApi.pay(id));
      if (url) {
        window.location.assign(url);
        return; // keep the spinner until the bank's page opens
      }
      await refetch();
    } catch (e) {
      setActionError(apiErrorText(e, "Не вдалося відкрити сторінку оплати. Спробуйте ще раз."));
    }
    setIsOpening(false);
  }, [id, refetch]);

  // Straight from the sale page: once, not when the customer comes back.
  const started = useRef(false);
  const payNow = (location.state as { payNow?: boolean } | null)?.payNow === true;
  useEffect(() => {
    if (!payNow || started.current) return;
    started.current = true;
    navigate(location.pathname + location.search, { replace: true, state: null });
    void pay();
  }, [payNow, location, navigate, pay]);

  // "Back" from the bank may show this page as it was left, with the spinner.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setIsOpening(false);
      void refetch();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [refetch]);

  // Only what was bought in this browser: the link itself can be opened by the person who got the gift.
  const { isLoggedIn } = auth;
  const hasNumber = !!sale?.number;
  useEffect(() => {
    if (!isLoggedIn || !hasNumber || !guestSales().includes(id)) return;
    certificateApi
      .claim(id)
      .then((claimed) => {
        forgetSale(id);
        queryClient.setQueryData(["certificate", id], claimed);
        void queryClient.invalidateQueries({ queryKey: ["account", "certificates"] });
      })
      .catch(() => undefined); // The next visit tries again.
  }, [id, isLoggedIn, hasNumber, queryClient]);

  const download = async () => {
    setActionError(null);
    try {
      await downloadPdf(id);
    } catch {
      setActionError("Не вдалося завантажити PDF. Спробуйте ще раз.");
    }
  };

  const notFound = !sale && [400, 404, 409].includes(errorStatus(error) ?? 0);
  const works = sale?.number !== undefined && !sale.used && !sale.blocked;
  const offersAccount = works && !isLoggedIn && !sale.hasAccount && guestSales().includes(id);

  return (
    <Box sx={{ width: "100%", overflowX: "hidden" }}>
      <Header />
      <Box component="main">
        <Box sx={{ height: { xs: 100, sm: 140 } }} />
        <Box sx={{ px: 2, py: 5, maxWidth: 620, minHeight: 360, mx: "auto", textAlign: "center" }}>
          <Box aria-live="polite">
            {sale && (
              <>
                <Box component="h1" sx={{ m: 0, fontSize: 22, fontWeight: 700 }}>
                  {heading(sale)}
                </Box>
                {!sale.number && (
                  <Box sx={{ mt: 2, fontSize: 24, fontWeight: 700, color: PAYMENT_STATES[sale.state].color }}>{sale.sum} грн</Box>
                )}
                {waiting && !isOpening && <WaitingDots text={waiting} color={PAYMENT_STATES[sale.state].color} />}
                <Box sx={{ mt: 2, fontSize: 14, lineHeight: 1.6, color: "rgba(0,0,0,0.6)", overflowWrap: "anywhere" }}>{details(sale)}</Box>
              </>
            )}
            {!sale && error && (
              <>
                <Box component="h1" sx={{ m: 0, fontSize: 20, fontWeight: 700 }}>
                  {notFound ? "Сертифікат не знайдено" : "Не вдалося завантажити сертифікат"}
                </Box>
                <Box sx={{ mt: 2, mb: 4, fontSize: 14, color: "rgba(0,0,0,0.6)" }}>
                  {apiErrorText(error, "Перевірте з’єднання з інтернетом і спробуйте ще раз.")}
                </Box>
                {!notFound && (
                  <Box sx={{ display: "flex", justifyContent: "center" }}>
                    <ToProductButton text="ОНОВИТИ" icon={() => null} onClick={() => void refetch()} />
                  </Box>
                )}
              </>
            )}
            {!sale && !error && <CircularProgress size={28} sx={{ color: colors.mainTextColor }} />}
          </Box>

          {sale && (
            <Box sx={{ mt: 4, opacity: sale.used || sale.blocked ? 0.5 : 1 }}>
              <CertificatePair sum={sale.sum} greeting={sale.greeting} number={sale.number} />
            </Box>
          )}

          {actionError && (
            <Box role="alert" sx={{ mt: 3, color: "#e53935", fontSize: 13 }}>
              {actionError}
            </Box>
          )}

          {sale && fromApp && (
            <Box sx={{ mt: 4, fontSize: 15, fontWeight: 700 }}>
              {canPay(sale.state)
                ? "Поверніться в додаток Little America, щоб спробувати ще раз."
                : "Тепер можна повернутися в додаток Little America."}
            </Box>
          )}

          {sale && !fromApp && (
            <Box sx={{ mt: 4, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              {isOpening ? (
                <CircularProgress size={28} sx={{ color: colors.mainTextColor }} />
              ) : (
                canPay(sale.state) && (
                  <>
                    <ToProductButton text={sale.state === "FAILED" ? "СПРОБУВАТИ ЩЕ РАЗ" : "СПЛАТИТИ ОНЛАЙН"} onClick={() => void pay()} />
                    <Box sx={{ fontSize: 12, color: colors.additionalTextColor }}>Карткою будь-якого банку, Google Pay або Apple Pay</Box>
                  </>
                )
              )}
              {works && (
                <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 1.5 }}>
                  <ToProductButton text="ЗАВАНТАЖИТИ PDF" icon={() => null} width={230} height={48} onClick={() => void download()} />
                  {sale.sendsLeft > 0 && (
                    <ToProductButton text="НАДІСЛАТИ ЩЕ РАЗ" icon={() => null} width={230} height={48} onClick={() => setIsSending(true)} />
                  )}
                </Box>
              )}
              {offersAccount && (
                <Box sx={{ mt: 2, width: "100%", p: 3, borderRadius: "16px", backgroundColor: "#fdeff3" }}>
                  <Box sx={{ fontSize: 16, fontWeight: 700 }}>Не загубіть сертифікат</Box>
                  <Box sx={{ mt: 1, mb: 2, fontSize: 14, lineHeight: 1.6 }}>
                    Увійдіть або зареєструйтеся, і він збережеться у вашому акаунті разом із замовленнями.
                  </Box>
                  <Box sx={{ display: "flex", justifyContent: "center" }}>
                    <ToProductButton text="ЗБЕРЕГТИ В АКАУНТІ" icon={() => null} height={48} onClick={() => auth.open("loginPhone")} />
                  </Box>
                </Box>
              )}
              <Box
                component="button"
                type="button"
                onClick={() => navigate(isLoggedIn && sale.hasAccount ? ROUTES.accountCertificates : ROUTES.certificates)}
                sx={{ minHeight: 44, background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700 }}
              >
                {isLoggedIn && sale.hasAccount ? "МОЇ СЕРТИФІКАТИ" : "КУПИТИ ЩЕ ОДИН"}
              </Box>
            </Box>
          )}
        </Box>
      </Box>
      <Footer />
      {isSending && sale && <SendCertificateDialog sale={sale} onClose={() => setIsSending(false)} />}
    </Box>
  );
}
