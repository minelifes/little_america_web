import { useEffect } from "react";
import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import { Link, useLocation } from "react-router-dom";
import Header from "../layout/Header";
import Footer from "../layout/Footer";
import GradientLine from "../common/GradientLine";
import { LEGAL_DATE, SELLER, STORE_ADDRESS, STORE_EMAIL, STORE_PHONE } from "../../legal/seller";
import { colors } from "../../theme/theme";

export interface LegalSection {
  /** For a link to this part of the page, as in /privacy#delete-account. */
  id: string;
  title: string;
  body: ReactNode;
}

interface LegalPageProps {
  title: string;
  intro: ReactNode;
  sections: LegalSection[];
  /** False for a short page. */
  withContents?: boolean;
}

/** Shared look of /privacy, /terms and /delete-account: contents on top, then numbered sections. */
export default function LegalPage({ title, intro, sections, withContents = true }: LegalPageProps) {
  const { hash } = useLocation();
  // The page is loaded after the address, so the browser has nothing to jump to by itself.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <Box sx={{ width: "100%", overflowX: "hidden" }}>
      <Header />
      <Box component="main" sx={{ display: "block" }}>
        <Box sx={{ height: { xs: 100, sm: 140 } }} />
        <Box
          component="h1"
          sx={{ m: 0, px: 2, textAlign: "center", fontSize: { xs: 20, sm: 24 }, fontWeight: 700, lineHeight: 1.35 }}
        >
          {title}
        </Box>
        <GradientLine padding="16px 32px 28px 32px" />

        <Box
          sx={{
            maxWidth: 800,
            mx: "auto",
            px: { xs: 2, md: 4 },
            pb: 8,
            fontSize: 15,
            lineHeight: 1.65,
            overflowWrap: "anywhere",
            "& p": { m: 0, mt: 1.5 },
            "& ul": { m: 0, mt: 1.5, pl: 3 },
            "& li": { mt: 0.75 },
            "& a": { color: colors.mainTextColor },
          }}
        >
          <Box sx={{ fontSize: 13, color: colors.additionalTextColor }}>Діє з {LEGAL_DATE}</Box>
          {intro}

          {withContents && (
            <Box component="nav" aria-label="Зміст" sx={{ mt: 3, p: 2.5, borderRadius: "16px", backgroundColor: "rgba(0,0,0,0.03)" }}>
              <Box sx={{ fontWeight: 700 }}>Зміст</Box>
              <Box component="ol" sx={{ m: 0, mt: 1, pl: 3 }}>
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </Box>
            </Box>
          )}

          {sections.map((s, i) => (
            // The header is fixed, so a jump from the contents has to stop below it.
            <Box component="section" key={s.id} id={s.id} sx={{ mt: 5, scrollMarginTop: { xs: "110px", sm: "150px" } }}>
              <Box component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 700, lineHeight: 1.4 }}>
                {i + 1}. {s.title}
              </Box>
              {s.body}
            </Box>
          ))}
        </Box>
      </Box>
      <Footer />
    </Box>
  );
}

export function EmailLink() {
  return <a href={`mailto:${STORE_EMAIL}`}>{STORE_EMAIL}</a>;
}

/** A link to the other page. */
export function PageLink({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to}>{children}</Link>;
}

/** Who sells and how to reach them. What is not filled in yet in legal/seller.ts is left out. */
export function SellerDetails() {
  return (
    <ul>
      <li>Магазин: Little America</li>
      <li>Продавець: {SELLER.name}</li>
      <li>РНОКПП: {SELLER.taxNumber}</li>
      <li>Адреса магазину для звернень: {STORE_ADDRESS}</li>
      <li>
        Електронна пошта: <EmailLink />
      </li>
      <li>
        Телефон (Viber, Telegram, WhatsApp): <a href={STORE_PHONE.href}>{STORE_PHONE.text}</a>
      </li>
      <li>Графік: будні 10:00–20:00, вихідні 10:00–18:00</li>
    </ul>
  );
}
