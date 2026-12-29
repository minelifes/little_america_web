import { useEffect, useState } from "react";
import Box from "@mui/material/Box";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import { CertificatePair } from "../components/certificates/CertificateView";
import GreetingField from "../components/certificates/GreetingField";
import FlatTextField from "../components/common/FlatTextField";
import GradientLine from "../components/common/GradientLine";
import ToProductButton from "../components/common/ToProductButton";
import { CardIcon, PaymentLogos } from "../components/order/PaymentOption";
import RequiredFieldsNote from "../components/order/RequiredFieldsNote";
import { apiErrorText } from "../api/errors";
import { useProfile } from "../api/hooks";
import { certificateApi } from "../api/services";
import { useAuth } from "../auth/AuthContext";
import { GREETING_LENGTH, isEmail, LETTER_LENGTH, parseSum, PRESET_SUMS, rememberSale } from "../certificates/certificate";
import { formatPhoneDisplay, parsePhoneDigits, toE164 } from "../order/phone";
import { ROUTES } from "../routes";
import type { WishRef } from "../api/types";
import { useSeo } from "../seo/useSeo";
import { colors } from "../theme/theme";

const heading = { m: 0, mt: 4, mb: 2, fontSize: 15, fontWeight: 700 } as const;
const fields = { display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 } as const;

/** Buying a gift certificate, for guests too. The certificate is made only after the payment. */
export default function CertificatesPage() {
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();
  const { data: profile } = useProfile();
  // Opened from somebody's list of presents.
  const gift = useLocation().state as { sum: number; wish?: WishRef } | null;
  const [sum, setSum] = useState(gift?.sum ?? PRESET_SUMS[2]);
  const [ownSum, setOwnSum] = useState(gift && !PRESET_SUMS.includes(gift.sum) ? String(gift.sum) : "");
  const [greeting, setGreeting] = useState("");
  const [buyer, setBuyer] = useState({ name: "", lastname: "", phone: "", email: "" });
  const [recipientEmail, setRecipientEmail] = useState("");
  const [letter, setLetter] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useSeo({
    title: "Подарунковий сертифікат",
    description: "Подарунковий сертифікат Little America на будь-яку суму з вашим привітанням. Надійде на пошту одразу після оплати.",
  });

  // Only what the client hasn't typed yet.
  useEffect(() => {
    if (!isLoggedIn || !profile) return;
    setBuyer((b) => ({
      name: b.name || profile.name || "",
      lastname: b.lastname || profile.lastname || "",
      phone: b.phone || parsePhoneDigits(profile.phone ?? ""),
      email: b.email || profile.email || "",
    }));
  }, [isLoggedIn, profile]);

  const isValid =
    sum > 0 &&
    buyer.name.trim() !== "" &&
    buyer.lastname.trim() !== "" &&
    buyer.phone.length === 9 &&
    isEmail(buyer.email) &&
    (recipientEmail.trim() === "" || isEmail(recipientEmail));

  const buy = async () => {
    setIsSaving(true);
    setError(null);
    try {
      const sale = await certificateApi.buy({
        sum,
        greeting: greeting.trim(),
        name: buyer.name.trim(),
        lastname: buyer.lastname.trim(),
        phone: toE164(buyer.phone),
        email: buyer.email.trim(),
        recipientEmail: recipientEmail.trim(),
        letter: letter.trim(),
        wish: gift?.wish,
      });
      if (!isLoggedIn) rememberSale(sale.id);
      navigate(`${ROUTES.certificate}${sale.id}`, { state: { payNow: true } });
    } catch (e) {
      setError(apiErrorText(e, "Не вдалося почати оплату. Спробуйте ще раз."));
      setIsSaving(false);
    }
  };

  const text = (key: "name" | "lastname" | "email", label: string, type = "text") => (
    <FlatTextField
      required
      type={type}
      placeholder={label}
      value={buyer[key]}
      inputProps={{ "aria-label": label, maxLength: 100 }}
      onChange={(e) => setBuyer({ ...buyer, [key]: e.target.value })}
    />
  );

  return (
    <Box sx={{ width: "100%", overflowX: "clip" }}>
      <Header />
      <Box component="main" sx={{ px: { xs: 2, md: 4 }, maxWidth: 1200, mx: "auto" }}>
        <Box sx={{ height: { xs: 100, sm: 140 } }} />
        <Box component="h1" sx={{ m: 0, fontSize: 22, fontWeight: 700 }}>
          Подарунковий сертифікат
        </Box>
        <GradientLine padding="16px 0 32px 0" />

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 1.1fr)" }, gap: { xs: 0, md: 6 } }}>
          <Box sx={{ position: { md: "sticky" }, top: 130, alignSelf: "start" }}>
            <CertificatePair sum={sum} greeting={greeting} />
            <Box sx={{ mt: 1.5, fontSize: 13, textAlign: "center", color: colors.additionalTextColor }}>
              Номер з’явиться після оплати
            </Box>
          </Box>

          <Box
            component="form"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (isValid && !isSaving) void buy();
            }}
          >
            <Box component="h2" id="sum-title" sx={{ ...heading, mt: { xs: 4, md: 0 } }}>
              Сума
            </Box>
            <Box role="radiogroup" aria-labelledby="sum-title" sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
              {PRESET_SUMS.map((preset) => {
                const active = ownSum === "" && sum === preset;
                return (
                  <Box
                    key={preset}
                    component="button"
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setSum(preset);
                      setOwnSum("");
                    }}
                    sx={{
                      minHeight: 44,
                      px: 2.5,
                      border: `1px solid ${active ? colors.mainTextColor : "rgba(0,0,0,0.15)"}`,
                      borderRadius: "22px",
                      backgroundColor: active ? colors.mainTextColor : "transparent",
                      color: active ? "#ffffff" : colors.mainTextColor,
                      fontFamily: "inherit",
                      fontSize: 14,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {preset} грн
                  </Box>
                );
              })}
            </Box>
            <FlatTextField
              placeholder="Інша сума, грн"
              value={ownSum}
              inputProps={{ inputMode: "numeric", "aria-label": "Інша сума" }}
              onChange={(e) => {
                const typed = parseSum(e.target.value);
                setOwnSum(typed ? String(typed) : "");
                setSum(typed || PRESET_SUMS[2]);
              }}
            />

            <Box component="h2" sx={heading}>
              Привітання на сертифікаті
            </Box>
            <GreetingField
              label="Привітання на сертифікаті"
              placeholder="Ваше привітання, не обов’язково"
              value={greeting}
              onChange={setGreeting}
              maxLength={GREETING_LENGTH}
            />

            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
              <Box component="h2" sx={heading}>
                Ваші дані
              </Box>
              <RequiredFieldsNote />
            </Box>
            <Box sx={fields}>
              {text("name", "Ім’я")}
              {text("lastname", "Прізвище")}
              <FlatTextField
                required
                type="tel"
                placeholder="Номер мобільного"
                value={formatPhoneDisplay(buyer.phone)}
                inputProps={{ "aria-label": "Номер мобільного" }}
                onChange={(e) => setBuyer({ ...buyer, phone: parsePhoneDigits(e.target.value) })}
              />
              {text("email", "Email", "email")}
            </Box>
            <Box sx={{ mt: 1, fontSize: 13, color: colors.additionalTextColor }}>На цю пошту надійде копія сертифіката.</Box>

            <Box component="h2" sx={heading}>
              Кому надіслати
            </Box>
            <Box sx={{ mb: 2 }}>
              <FlatTextField
                type="email"
                placeholder="Email отримувача, не обов’язково"
                value={recipientEmail}
                inputProps={{ "aria-label": "Email отримувача", maxLength: 100 }}
                onChange={(e) => setRecipientEmail(e.target.value)}
              />
            </Box>
            {recipientEmail.trim() !== "" && (
              <GreetingField
                label="Текст у листі"
                placeholder="Текст у листі, не обов’язково"
                value={letter}
                onChange={setLetter}
                maxLength={LETTER_LENGTH}
              />
            )}
            <Box sx={{ mt: 1, fontSize: 13, lineHeight: 1.5, color: colors.additionalTextColor }}>
              Лист надійде з пошти Little America. Отримувача можна вказати й після оплати.
            </Box>

            <Box component="h2" sx={heading}>
              Оплата
            </Box>
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2, p: 2, border: "1.5px solid #EDA1BA", borderRadius: "14px", backgroundColor: "#FDF1F5" }}>
              <CardIcon />
              <Box sx={{ flex: "1 1 200px", fontSize: 14, fontWeight: 700 }}>Онлайн-оплата карткою, Google Pay або Apple Pay</Box>
              <PaymentLogos />
            </Box>

            <Box sx={{ mt: 3, fontSize: 13, lineHeight: 1.6, color: colors.additionalTextColor }}>
              Сертифікат використовується один раз, залишок не повертається. Ви не зможете оплатити ним власне замовлення онлайн.
              Усі продажі остаточні, крім випадків, передбачених законом.{" "}
              <Box component={Link} to={`${ROUTES.terms}#certificates`} sx={{ color: "inherit" }}>
                Умови
              </Box>
            </Box>
            {error && (
              <Box role="alert" sx={{ mt: 2, color: "#e53935", fontSize: 13 }}>
                {error}
              </Box>
            )}
            <Box sx={{ mt: 3, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
              <Box sx={{ fontSize: 16 }}>
                До сплати: <b>{sum} грн</b>
              </Box>
              <ToProductButton text={isSaving ? "ЗАЧЕКАЙТЕ…" : "ПЕРЕЙТИ ДО ОПЛАТИ"} width={260} height={48} disabled={!isValid || isSaving} />
            </Box>
          </Box>
        </Box>
        <Box sx={{ height: 80 }} />
      </Box>
      <Footer />
    </Box>
  );
}
