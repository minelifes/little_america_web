// Ported from lib/routes/route_names.dart
export const ROUTES = {
  home: "/",
  product: "/product/",
  // Legacy alias only — the old Flutter site served product pages at
  // /products/:id (plural) and Google indexed those URLs. Routes to the
  // same ProductPage as `product` above, but ProductPage forces its SEO
  // canonical link to the /product/:id form regardless of which path was
  // used to reach it, so search engines consolidate onto one URL instead
  // of indexing both as separate/duplicate pages.
  productLegacy: "/products/",
  byCategory: "/category/",
  products: "/products",
  aboutUs: "/aboutUs",
  contacts: "/contacts",
  // The App Store, Google Play and the app link to these two.
  privacy: "/privacy",
  terms: "/terms",
  // For the "Data safety" form of Google Play.
  deleteAccount: "/delete-account",
  // NOT ported — landing page for the printed QR code (site / socials chooser).
  qr: "/qr",
  // What clients can take for bonuses. The reminder email of the server links here.
  bonuses: "/bonuses",
  // Selling gift certificates.
  certificates: "/certificates",
  // The paid one. The bank returns the customer here, so the server builds this address too.
  certificate: "/certificates/",
  order: "/order",
  // The bank returns the customer here, so the server builds this address too.
  orderPayment: "/order/payment/",
  // NOT ported from Dart — no account/settings or order-history page exists there.
  accountSettings: "/account/settings",
  accountOrders: "/account/orders",
  accountOrderDetail: "/account/orders/",
  // "Мої покупки" — in-store purchases linked to this client by phone
  // (see OrdersPage vs PurchasesPage), sharing the same detail route/page
  // as "Замовлення" above (order detail doesn't care about origin).
  accountPurchases: "/account/purchases",
  accountCoupons: "/account/coupons",
  accountCertificates: "/account/certificates",
  accountAddresses: "/account/addresses",
  accountBonuses: "/account/bonuses",
  // "Обране": products with a heart, the same address as in the app.
  likes: "/likes",
  // "Бажанки": lists of the client, and the one that somebody shared.
  wishlists: "/wishlists",
  wishlist: "/wishlist/",
} as const;
