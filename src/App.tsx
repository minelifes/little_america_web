import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import ScrollToTop from "./components/common/ScrollToTop";
import { ROUTES } from "./routes";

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
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const DeleteAccountPage = lazy(() => import("./pages/DeleteAccountPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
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
const CertificatesPage = lazy(() => import("./pages/CertificatesPage"));
const CertificatePage = lazy(() => import("./pages/CertificatePage"));
const MyCertificatesPage = lazy(() => import("./pages/MyCertificatesPage"));
const LikesPage = lazy(() => import("./pages/LikesPage"));
const WishlistsPage = lazy(() => import("./pages/WishlistsPage"));
const WishlistPage = lazy(() => import("./pages/WishlistPage"));
const SharedWishlistPage = lazy(() => import("./pages/SharedWishlistPage"));
const BonusProductsPage = lazy(() => import("./pages/BonusProductsPage"));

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
          <Route path={ROUTES.privacy} element={<PrivacyPage />} />
          <Route path={ROUTES.deleteAccount} element={<DeleteAccountPage />} />
          <Route path={ROUTES.terms} element={<TermsPage />} />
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
          <Route path={ROUTES.certificates} element={<CertificatesPage />} />
          <Route path={`${ROUTES.certificate}:id`} element={<CertificatePage />} />
          <Route path={ROUTES.accountCertificates} element={<MyCertificatesPage />} />
          <Route path={ROUTES.accountAddresses} element={<AddressesPage />} />
          <Route path={ROUTES.accountBonuses} element={<BonusesPage />} />
          <Route path={ROUTES.bonuses} element={<BonusProductsPage />} />
          <Route path={ROUTES.likes} element={<LikesPage />} />
          <Route path={ROUTES.wishlists} element={<WishlistsPage />} />
          <Route path={`${ROUTES.wishlists}/:id`} element={<WishlistPage />} />
          <Route path={`${ROUTES.wishlist}:shareId`} element={<SharedWishlistPage />} />
        </Routes>
      </Suspense>
    </>
  );
}
