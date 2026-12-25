import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import ScrollToTop from "./components/common/ScrollToTop";
import { ROUTES } from "./routes";
import { useBonuses } from "./api/constants";

// Route-level code splitting — each page becomes its own chunk instead of
// all of them (plus their dependencies, e.g. OrderDetailPage's receipt/PDF
// code) being eagerly bundled into one ~1.4MB main chunk that every visitor
// downloads just to see the Home page. See PageFallback below for what
// shows while a chunk is still loading.
const HomePage = lazy(() => import("./pages/HomePage"));
const CategoryPage = lazy(() => import("./pages/CategoryPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const ProductsPage = lazy(() => import("./pages/ProductsPage"));
const AboutUsPage = lazy(() => import("./pages/AboutUsPage"));
const ContactsPage = lazy(() => import("./pages/ContactsPage"));
const QrPage = lazy(() => import("./pages/QrPage"));
const OrderPage = lazy(() => import("./pages/OrderPage"));
const OrderPaymentPage = lazy(() => import("./pages/OrderPaymentPage"));
const AccountSettingsPage = lazy(() => import("./pages/AccountSettingsPage"));
const OrdersPage = lazy(() => import("./pages/OrdersPage"));
const PurchasesPage = lazy(() => import("./pages/PurchasesPage"));
const OrderDetailPage = lazy(() => import("./pages/OrderDetailPage"));
const CouponsPage = lazy(() => import("./pages/CouponsPage"));
const AddressesPage = lazy(() => import("./pages/AddressesPage"));
const BonusesPage = lazy(() => import("./pages/BonusesPage"));
const BonusDetailPage = lazy(() => import("./pages/BonusDetailPage"));

// Minimal, style-agnostic placeholder shown only for the brief window while
// a route's chunk downloads (near-instant after the first visit, since the
// browser caches it) — pages already have their own skeletons for data
// loading, this is just for the code itself arriving.
function PageFallback() {
  return (
    <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
      <CircularProgress size={28} thickness={4} />
    </Box>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path={ROUTES.home} element={<HomePage />} />
          {/* Legacy alias for old Flutter-site URLs Google indexed (/products/:id, plural) — renders the same ProductPage as /product/:id. */}
          <Route path={`${ROUTES.productLegacy}:id`} element={<ProductPage />} />
          <Route path={ROUTES.products} element={<ProductsPage />} />
          <Route path={`${ROUTES.byCategory}:id`} element={<CategoryPage />} />
          <Route path={`${ROUTES.product}:id`} element={<ProductPage />} />
          <Route path={ROUTES.aboutUs} element={<AboutUsPage />} />
          <Route path={ROUTES.contacts} element={<ContactsPage />} />
          <Route path={ROUTES.qr} element={<QrPage />} />
          <Route path={ROUTES.order}element={<OrderPage />} />
          <Route path={`${ROUTES.orderPayment}:id`} element={<OrderPaymentPage />} />
          <Route
            path={ROUTES.accountSettings}
            element={<AccountSettingsPage />}
          />
          <Route path={ROUTES.accountOrders} element={<OrdersPage />} />
          <Route path={ROUTES.accountPurchases} element={<PurchasesPage />} />
          <Route
            path={`${ROUTES.accountOrderDetail}:number`}
            element={<OrderDetailPage />}
          />
          <Route path={ROUTES.accountCoupons} element={<CouponsPage />} />
          <Route path={ROUTES.accountAddresses} element={<AddressesPage />} />
          {/* Bonuses program isn't launched yet — see api/constants.ts's
              useBonuses doc comment. Routes stay registered (so old links
              don't 404) but redirect to account settings while disabled. */}
          <Route
            path={ROUTES.accountBonuses}
            element={useBonuses ? <BonusesPage /> : <Navigate to={ROUTES.accountSettings} replace />}
          />
          <Route
            path={`${ROUTES.accountBonusDetail}:number`}
            element={useBonuses ? <BonusDetailPage /> : <Navigate to={ROUTES.accountSettings} replace />}
          />
        </Routes>
      </Suspense>
    </>
  );
}
