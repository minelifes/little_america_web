import Box from "@mui/material/Box";
import DeleteAccount from "../components/account/DeleteAccount";
import SettingsTextLink from "../components/account/SettingsTextLink";
import {
  DeletedData,
  DeletionByEmail,
  DeletionInApp,
  DeletionOnSite,
  KeptData,
} from "../components/legal/AccountDeletion";
import LegalPage, { PageLink } from "../components/legal/LegalPage";
import type { LegalSection } from "../components/legal/LegalPage";
import { useAuth } from "../auth/AuthContext";
import { ROUTES } from "../routes";
import { useSeo } from "../seo/useSeo";

/** Starts the deletion on this page, so nobody has to look for it in the settings. */
function DeleteHere() {
  const auth = useAuth();
  return (
    <Box sx={{ mt: 2.5 }}>
      {auth.isLoggedIn ? (
        <DeleteAccount />
      ) : (
        <SettingsTextLink
          text="УВІЙТИ, ЩОБ ВИДАЛИТИ АКАУНТ"
          color="#e53935"
          onClick={() => auth.open("loginPhone", "Увійдіть, щоб видалити акаунт.")}
        />
      )}
    </Box>
  );
}

const SECTIONS: LegalSection[] = [
  {
    id: "how",
    title: "Як видалити акаунт",
    body: (
      <>
        <DeletionInApp />
        <DeletionOnSite />
        <DeleteHere />
        <DeletionByEmail />
      </>
    ),
  },
  { id: "deleted", title: "Що буде видалено", body: <DeletedData /> },
  {
    id: "kept",
    title: "Що залишиться і на який строк",
    body: (
      <>
        <KeptData />
        <p>
          Докладніше про ваші дані: <PageLink to={ROUTES.privacy}>Політика конфіденційності</PageLink>.
        </p>
      </>
    ),
  },
];

/** Google Play asks for this address in the "Data safety" form. It must open without signing in and name the app. */
export default function DeleteAccountPage() {
  useSeo({
    title: "Видалення акаунта",
    description:
      "Як видалити акаунт Little America Store у застосунку, на сайті або через пошту, які дані видаляються та які залишаються.",
    canonicalPath: ROUTES.deleteAccount,
  });

  return (
    <LegalPage
      title="Видалення акаунта Little America Store"
      intro={
        <p>
          Акаунт один для застосунку Little America Store і сайту littleamerica.store. Ви можете видалити його будь-коли,
          застосунок для цього не потрібен.
        </p>
      }
      sections={SECTIONS}
      withContents={false}
    />
  );
}
