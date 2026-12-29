import { httpClient } from "./client";
import type {
  SharedWishlist,
  WishlistRequest,
  Wishlists,
  WishRequest,
  AddressRequest,
  BonusInfo,
  BonusProduct,
  BonusTransaction,
  BrandModel,
  CategoryModel,
  CertificateGreeting,
  CertificateSale,
  CertificateSaleRequest,
  ChangePasswordRequest,
  ChangePasswordResponse,
  CheckPhoneRequest,
  CheckPhoneResponse,
  ClientAddress,
  Coupon,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  GiftCertificate,
  ReceivedCertificate,
  LoginByPhoneRequest,
  LoginRequest,
  MyCoupons,
  MyReview,
  NewsModel,
  NPCityInfo,
  NPWarehouse,
  OptimizedProductModel,
  OrderDetail,
  OnlinePayment,
  OrderRequest,
  SavedOrder,
  PagedOrders,
  Receipt,
  PaginatedResponse,
  ProductModel,
  ProductRating,
  ProductReviews,
  RawCategoryModel,
  RegisterRequest,
  RegisterResponse,
  RegisterVerifyRequest,
  ResendVerificationRequest,
  ResendVerificationResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  SearchFilters,
  UpdateProfileRequest,
  UserProfile,
  SocialAccount,
  SocialAnswers,
  SocialDetails,
  SocialProvider,
  UserTokenData,
  VerifyEmailCodeRequest,
  VerifyEmailCodeResponse,
  WalletModel,
} from "./types";

// Ported from lib/app/networking/services/news_api.dart
export const newsApi = {
  getNews: async (): Promise<NewsModel[]> => {
    const { data } = await httpClient.get<NewsModel[]>("/api/v2/news/list");
    return data;
  },
};

// A category is a top-level/master category when it has no parent — the API
// has been seen to express that either as a flat `pid`/`parentId` (null for
// root) or as a nested `parent: { id }` object (the shape the older Flutter
// source used). Normalize both into a single `pid: number | null` field so
// the rest of the app only has to check one thing.
function normalizeCategory(raw: RawCategoryModel): CategoryModel {
  const pid = raw.pid ?? raw.parentId ?? raw.parent?.id ?? null;
  return { ...raw, pid };
}

// Ported from lib/app/networking/services/category_api.dart
export const categoryApi = {
  getCategories: async (): Promise<CategoryModel[]> => {
    const { data } =
      await httpClient.get<RawCategoryModel[]>("/api/v2/category");
    return data.map(normalizeCategory);
  },
};

// Ported from lib/app/networking/services/product_api.dart
/** Liked products of the signed-in client, the same as in the app. Every answer is the whole list, newest first. */
export const likeApi = {
  list: async (): Promise<number[]> => (await httpClient.get<{ ids: number[] }>("/api/v2/liked")).data.ids,
  /** Adds the likes collected without an account, removes nothing. */
  merge: async (ids: number[]): Promise<number[]> => (await httpClient.post<{ ids: number[] }>("/api/v2/liked/merge", { ids })).data.ids,
  set: async (id: number, liked: boolean): Promise<number[]> =>
    (await httpClient.request<{ ids: number[] }>({ url: `/api/v2/liked/${id}`, method: liked ? "put" : "delete" })).data.ids,
};

export const productApi = {
  getLast: async (
    limit: number,
    page: number,
  ): Promise<OptimizedProductModel[]> => {
    const { data } = await httpClient.get<OptimizedProductModel[]>(
      "/api/v2/product/last",
      { params: { page, limit } },
    );
    return data;
  },

  getByCategory: async (
    id: number,
    page = 1,
  ): Promise<PaginatedResponse<OptimizedProductModel>> => {
    const { data } = await httpClient.get<
      PaginatedResponse<OptimizedProductModel>
    >(`/api/v2/product/web/by/category/${id}`, { params: { page } });
    return data;
  },

  // NOTE: no equivalent endpoint exists in the current Flutter source for the
  // "АКЦІЙНІ ПРОПОЗИЦІЇ" (sale) grid seen in the target screenshots. Using
  // the same "last products" endpoint as a placeholder data source until the
  // real sale/promo endpoint is confirmed — swap this out once known.
  getSale: async (
    limit: number,
    page: number,
  ): Promise<OptimizedProductModel[]> => {
    const { data } = await httpClient.get<OptimizedProductModel[]>(
      "/api/v2/product/last",
      { params: { page, limit } },
    );
    return data;
  },

  getById: async (id: number): Promise<ProductModel> => {
    const { data } = await httpClient.get<ProductModel>(
      `/api/v2/product/${id}`,
    );
    return data;
  },

  /** Recommended product ids for a category — the product page filters out its own id and resolves the rest via getByIds. */
  recommendation: async (categoryId: number): Promise<number[]> => {
    const { data } = await httpClient.get<{ id: number }[]>(
      `/api/v2/product/recs/${categoryId}`,
    );
    return data.map((e) => e.id);
  },

  getByIds: async (ids: number[]): Promise<OptimizedProductModel[]> => {
    const { data } = await httpClient.post<OptimizedProductModel[]>(
      "/api/v2/product/optimized/byIds",
      { ids },
    );
    return data;
  },

  // Confirmed real endpoint — a dedicated route added on the backend for
  // this filter panel (POST /api/v2/product/optimized/filter, distinct from
  // the header live-search dropdown's /optimized/search). Body matches
  // SearchFilters 1:1 (ProductFilterRequest on the Kotlin side); response is
  // { content, total, pageable } — pageable is ignored here since
  // PaginatedResponse only reads content/total.
  search: async (
    filters: SearchFilters,
    page = 1,
  ): Promise<PaginatedResponse<OptimizedProductModel>> => {
    const { data } = await httpClient.post<
      PaginatedResponse<OptimizedProductModel>
    >("/api/v2/product/optimized/filter", filters, { params: { page } });
    return data;
  },
};

// Confirmed real endpoint — GET /api/v2/brands/ (plural, trailing slash;
// not /api/v2/brand as originally guessed). Callers should still treat
// failures as "no brands available" rather than a hard error (see
// useBrands in ./hooks, which sets retry: false).
export const brandApi = {
  list: async (): Promise<BrandModel[]> => {
    const { data } = await httpClient.get<BrandModel[]>("/api/v2/brands/");
    return data;
  },
};

// Ported from lib/app/networking/services/np_api.dart's two live (non-commented-out)
// Nova Poshta endpoints — everything else in that file is dead/unused code.
export const npApi = {
  // POST /api/v2/newpost/city/search, body { CityName, Limit, Page } — only
  // called once the query is 3+ chars (see useCitySearch).
  searchCity: async (cityName: string): Promise<NPCityInfo[]> => {
    const { data } = await httpClient.post<NPCityInfo[]>(
      "/api/v2/newpost/city/search",
      {
        CityName: cityName,
        Limit: "50",
        Page: "1",
      },
    );
    return data;
  },

  // POST /api/v2/newpost/warehouse/by/city, body { cityRef } — cityRef here
  // is the selected city's `npDeliveryCity` field (not `id`/`npRef`), per
  // np_delivery_select.dart's loadWarehouses(selected.npDeliveryCity) call.
  // Loads the full warehouse list for the city up front; the UI then filters
  // client-side as the user types (not a live per-keystroke search).
  searchWarehouses: async (cityRef: string): Promise<NPWarehouse[]> => {
    const { data } = await httpClient.post<NPWarehouse[]>(
      "/api/v2/newpost/warehouse/by/city",
      { cityRef },
    );
    return data;
  },
};

/** Every answer is the whole list, the main address first. */
export const addressApi = {
  list: async (): Promise<ClientAddress[]> => (await httpClient.get<ClientAddress[]>("/api/v2/addresses")).data,
  /** A new one without `id`. */
  save: async (address: AddressRequest, id?: string): Promise<ClientAddress[]> =>
    (
      await (id
        ? httpClient.put<ClientAddress[]>(`/api/v2/addresses/${id}`, address)
        : httpClient.post<ClientAddress[]>("/api/v2/addresses", address))
    ).data,
  remove: async (id: string): Promise<ClientAddress[]> =>
    (await httpClient.delete<ClientAddress[]>(`/api/v2/addresses/${id}`)).data,
};

// Ported from lib/app/networking/services/order_api.dart.
export const orderApi = {
  // POST /api/v2/order/web/save answers with the whole order.
  save: async (order: OrderRequest): Promise<SavedOrder> => {
    const { data } = await httpClient.post<SavedOrder>("/api/v2/order/web/save", order);
    // A server before certificates doesn't send toPay.
    return { id: data.id, number: data.number, sum: data.sum, toPay: data.toPay ?? data.sum };
  },

  // NOT ported — My Orders list/detail. Confirmed real endpoints added to
  // the Kotlin backend in this pass (see OrderController.getWebAll/getWebDetail).
  // Requires a logged-in user — the auth header is attached automatically
  // by the httpClient interceptor (see api/client.ts) whenever a real user
  // token is present.
  // `online` splits the customer's order history into two separate pages —
  // true for "Замовлення" (web/storefront checkout, the default — matches
  // the backend's own default so existing callers don't need to change),
  // false for "Мої покупки" (in-store sales staff linked to this client by
  // phone — see OrdersPage vs InStorePurchasesPage).
  getWebList: async (
    page = 1,
    count = 10,
    online = true,
  ): Promise<PagedOrders> => {
    const { data } = await httpClient.get<PagedOrders>(
      "/api/v2/order/web/list",
      { params: { page, count, online } },
    );
    return data;
  },

  getWebDetail: async (number: string): Promise<OrderDetail> => {
    const { data } = await httpClient.get<OrderDetail>(
      `/api/v2/order/web/${number}`,
    );
    return data;
  },

  getReceipt: async (number: string): Promise<Receipt> => {
    const { data } = await httpClient.get<Receipt>(
      `/api/v2/order/web/${number}/receipt`,
    );
    return data;
  },
};

export const bonusApi = {
  getInfo: async (): Promise<BonusInfo> => {
    const { data } = await httpClient.get<BonusInfo>("/api/v2/bonuses/info");
    return data;
  },

  getProducts: async (): Promise<BonusProduct[]> => {
    const { data } = await httpClient.get<BonusProduct[]>("/api/v2/bonuses/products");
    return data;
  },
};

export const BONUS_HISTORY_PAGE = 50;

export const walletApi = {
  getWallet: async (): Promise<WalletModel> => {
    const { data } = await httpClient.get<WalletModel>("/api/v2/wallet");
    return data;
  },

  getHistory: async (page = 1, count = BONUS_HISTORY_PAGE): Promise<BonusTransaction[]> => {
    const { data } = await httpClient.get<BonusTransaction[]>(
      "/api/v2/wallet/history",
      { params: { page, count } },
    );
    return data;
  },
};

// Account auth — client (storefront customer) endpoints, tenant-scoped on
// the backend (see ClientAuthController.kt). Deliberately under
// /api/v3/client-auth/**, NOT /api/v2/auth/** — the latter is the
// master-DB admin/worker login (used by e.g. the admin panel/POS app) and
// customers were wrongly wired into it in an earlier pass; clients are a
// completely separate identity that only ever exists inside one store's
// own tenant database (see multitenancy notes in ClientEntity.kt on the
// backend). Also: naming it "/client-auth" rather than "/auth/client"
// deliberately avoids httpClient's interceptor skip-headers-under-"/auth"
// check (see api/client.ts) — these calls DO need the ProjectID header
// (and, once logged in, the client's own Authorization token), unlike the
// truly header-less endpoints under /auth.
export const authUserApi = {
  login: async (request: LoginRequest): Promise<UserTokenData> => {
    const { data } = await httpClient.post<UserTokenData>(
      "/api/v3/client-auth/login",
      request,
    );
    return data;
  },

  // No longer returns a token directly — registration now requires a
  // second "verify your email" step (see verifyRegistrationEmail below).
  register: async (request: RegisterRequest): Promise<RegisterResponse> => {
    const { data } = await httpClient.post<RegisterResponse>(
      "/api/v3/client-auth/register",
      request,
    );
    return data;
  },

  // Step 2 of registration — submits the 6-digit code emailed after
  // register(). Success returns a real token, logging the user in.
  verifyRegistrationEmail: async (
    request: RegisterVerifyRequest,
  ): Promise<UserTokenData> => {
    const { data } = await httpClient.post<UserTokenData>(
      "/api/v3/client-auth/verify-registration-email",
      request,
    );
    return data;
  },

  resendVerificationEmail: async (
    request: ResendVerificationRequest,
  ): Promise<ResendVerificationResponse> => {
    const { data } = await httpClient.post<ResendVerificationResponse>(
      "/api/v3/client-auth/resend-verification-email",
      request,
    );
    return data;
  },

  forgotPassword: async (
    request: ForgotPasswordRequest,
  ): Promise<ForgotPasswordResponse> => {
    const { data } = await httpClient.post<ForgotPasswordResponse>(
      "/api/v3/client-auth/forgot-password",
      request,
    );
    return data;
  },

  verifyEmailCode: async (
    request: VerifyEmailCodeRequest,
  ): Promise<VerifyEmailCodeResponse> => {
    const { data } = await httpClient.post<VerifyEmailCodeResponse>(
      "/api/v3/client-auth/verify-reset-code",
      request,
    );
    return data;
  },

  resetPassword: async (
    request: ResetPasswordRequest,
  ): Promise<ResetPasswordResponse> => {
    const { data } = await httpClient.post<ResetPasswordResponse>(
      "/api/v3/client-auth/reset-password",
      request,
    );
    return data;
  },

  // Phone login — see PhoneLoginDialog. checkPhone tells the UI which form
  // to render next; loginByPhone mirrors login() but is keyed by phone.
  checkPhone: async (
    request: CheckPhoneRequest,
  ): Promise<CheckPhoneResponse> => {
    const { data } = await httpClient.post<CheckPhoneResponse>(
      "/api/v3/client-auth/check-phone",
      request,
    );
    return data;
  },

  loginByPhone: async (
    request: LoginByPhoneRequest,
  ): Promise<UserTokenData> => {
    const { data } = await httpClient.post<UserTokenData>(
      "/api/v3/client-auth/login-by-phone",
      request,
    );
    return data;
  },

  // NOT ported — profile fetch/update + change-password. Confirmed real
  // endpoints added to the Kotlin backend in this pass (see
  // ClientAuthController /me, /change-password) — previously the account
  // screen/settings form only ever showed locally-cached name/email
  // captured at login time and never actually persisted edits (see
  // AuthContext.userDisplay comments).
  me: async (): Promise<UserProfile> => {
    const { data } = await httpClient.get<UserProfile>(
      "/api/v3/client-auth/me",
    );
    return data;
  },

  updateMe: async (request: UpdateProfileRequest): Promise<UserProfile> => {
    const { data } = await httpClient.put<UserProfile>(
      "/api/v3/client-auth/me",
      request,
    );
    return data;
  },

  changePassword: async (
    request: ChangePasswordRequest,
  ): Promise<ChangePasswordResponse> => {
    const { data } = await httpClient.post<ChangePasswordResponse>(
      "/api/v3/client-auth/change-password",
      request,
    );
    return data;
  },

  /** Either a session, or 202: the customer is new and is asked for the phone, then the same account is sent again. */
  social: async (
    account: SocialAccount,
    answers: SocialAnswers,
  ): Promise<{ token: UserTokenData; details?: undefined } | { token?: undefined; details: SocialDetails }> => {
    const { status, data } = await httpClient.post("/api/v3/client-auth/social", { ...account, ...answers });
    return status === 202 ? { details: data } : { token: data };
  },

  /** Adds Google or Apple to the account of the signed-in customer. */
  link: async ({ provider, token, nonce }: SocialAccount): Promise<void> => {
    await httpClient.post("/api/v3/client-auth/link", { provider, token, nonce });
  },

  unlink: async (provider: SocialProvider): Promise<void> => {
    await httpClient.post("/api/v3/client-auth/unlink", { provider });
  },

  /**
   * For good. `withoutApple`: the app also ends the link at Apple's side with one more window of Apple, here the
   * account is deleted without it, as the app does where Apple can't be asked.
   */
  deleteAccount: async (): Promise<void> => {
    await httpClient.post("/api/v3/client-auth/delete-account", { withoutApple: true });
  },
};

export const couponApi = {
  getMine: async (): Promise<MyCoupons> => {
    const { data } = await httpClient.get<MyCoupons>("/api/v2/coupons/mine");
    return data;
  },

  /** Fails with 404 for an unknown code and with the reason for one that can't be used. */
  check: async (code: string): Promise<Coupon> => {
    const { data } = await httpClient.post<Coupon>("/api/v2/coupons/check", { code });
    return data;
  },
};

const sale = (id: string) => `/api/v2/gift/sales/${encodeURIComponent(id)}`;

/** Gift certificates: buying them and paying with them. */
export const certificateApi = {
  greetings: async (): Promise<CertificateGreeting[]> =>
    (await httpClient.get<CertificateGreeting[]>("/api/v2/gift/greetings")).data,

  buy: async (request: CertificateSaleRequest): Promise<CertificateSale> =>
    (await httpClient.post<CertificateSale>("/api/v2/gift/sales", request)).data,

  get: async (id: string): Promise<CertificateSale> =>
    (await httpClient.get<CertificateSale>(sale(id), { timeout: 20_000 })).data,

  /** Asking twice is safe, the same as with orders. */
  pay: async (id: string): Promise<OnlinePayment> =>
    (await httpClient.post<OnlinePayment>(`${sale(id)}/pay`, undefined, { params: { from: "web" }, timeout: 45_000 })).data,

  pdf: async (id: string): Promise<Blob> =>
    (await httpClient.get<Blob>(`${sale(id)}/pdf`, { responseType: "blob", timeout: 30_000 })).data,

  /** Without an email to the same person again. */
  send: async (id: string, email: string): Promise<CertificateSale> =>
    (await httpClient.post<CertificateSale>(`${sale(id)}/send`, { email: email || undefined }, { timeout: 45_000 })).data,

  /** Saves what a guest bought in the account that is signed in now. */
  claim: async (id: string): Promise<CertificateSale> => (await httpClient.post<CertificateSale>(`${sale(id)}/claim`)).data,

  mine: async (): Promise<CertificateSale[]> => (await httpClient.get<CertificateSale[]>("/api/v2/gift/mine")).data,

  /** What others sent to this client, also before they had an account. */
  received: async (): Promise<ReceivedCertificate[]> =>
    (await httpClient.get<ReceivedCertificate[]>("/api/v2/gift/received")).data,

  receivedPdf: async (number: string): Promise<Blob> =>
    (await httpClient.get<Blob>(`/api/v2/gift/received/${encodeURIComponent(number)}/pdf`, { responseType: "blob", timeout: 30_000 })).data,

  /** Fails with the reason when an order can't be paid with it. The phone and email are of a guest. */
  check: async (number: string, phone?: string, email?: string): Promise<GiftCertificate> =>
    (await httpClient.post<GiftCertificate>("/api/v2/gift/check", { number, phone, email })).data,
};

// Only our server talks to the bank. The browser gets the address of its page.
export const paymentApi = {
  /** Asking twice is safe: the server gives the same invoice while it can be paid. */
  pay: async (orderId: string): Promise<OnlinePayment> => {
    const { data } = await httpClient.post<OnlinePayment>(
      `/api/v2/payments/order/${encodeURIComponent(orderId)}`,
      undefined,
      // The server may ask the bank several times.
      { params: { from: "web" }, timeout: 45_000 },
    );
    return data;
  },

  get: async (orderId: string): Promise<OnlinePayment> => {
    const { data } = await httpClient.get<OnlinePayment>(`/api/v2/payments/order/${encodeURIComponent(orderId)}`, {
      timeout: 20_000,
    });
    return data;
  },
};

// Stars and comments. Only approved reviews are shown and counted; a sent
// review waits for the staff in SmartSeller.
export const reviewApi = {
  /** Newest first, 20 a page, from 1. */
  list: async (productId: number, page = 1): Promise<ProductReviews> => {
    const { data } = await httpClient.get<ProductReviews>(`/api/v2/reviews/product/${productId}`, { params: { page } });
    return { rating: data.rating, total: data.total, content: data.content ?? [] };
  },

  /** At most MAX_RATINGS ids, see reviews/reviews.ts. */
  ratings: async (ids: number[]): Promise<ProductRating[]> => {
    const { data } = await httpClient.get<ProductRating[]>("/api/v2/reviews/ratings", {
      params: { ids: ids.join(",") },
    });
    return data;
  },

  /** null when the customer hasn't written one. Needs a logged-in customer. */
  mine: async (productId: number): Promise<MyReview | null> => {
    const { data } = await httpClient.get<{ review?: MyReview }>(`/api/v2/reviews/product/${productId}/mine`);
    return data.review ?? null;
  },

  /** One review per customer and product: sending again replaces it, and it waits for the check again. */
  submit: async (productId: number, rating: number, text: string, captchaToken: string): Promise<MyReview | null> => {
    const { data } = await httpClient.post<{ review?: MyReview }>(`/api/v2/reviews/product/${productId}`, {
      rating,
      text,
      captchaToken,
    });
    return data.review ?? null;
  },
};

const wishlists = "/api/v2/wishlists";
const sharedList = (shareId: string) => `${wishlists}/shared/${encodeURIComponent(shareId)}`;

/** "Бажанки". Every change of the owner answers with all their lists. */
export const wishlistApi = {
  all: async (): Promise<Wishlists> => (await httpClient.get<Wishlists>(wishlists)).data,
  save: async (list: WishlistRequest, id?: string): Promise<Wishlists> =>
    (await (id ? httpClient.put<Wishlists>(`${wishlists}/${id}`, list) : httpClient.post<Wishlists>(wishlists, list))).data,
  remove: async (id: string): Promise<Wishlists> => (await httpClient.delete<Wishlists>(`${wishlists}/${id}`)).data,
  add: async (id: string, wish: WishRequest): Promise<Wishlists> => (await httpClient.post<Wishlists>(`${wishlists}/${id}/items`, wish)).data,
  change: async (id: string, item: number, wish: WishRequest): Promise<Wishlists> =>
    (await httpClient.put<Wishlists>(`${wishlists}/${id}/items/${item}`, wish)).data,
  take: async (id: string, item: number): Promise<Wishlists> => (await httpClient.delete<Wishlists>(`${wishlists}/${id}/items/${item}`)).data,
  share: async (id: string, marksOn: boolean): Promise<Wishlists> => (await httpClient.post<Wishlists>(`${wishlists}/${id}/share`, { marksOn })).data,
  replaceLink: async (id: string): Promise<Wishlists> => (await httpClient.post<Wishlists>(`${wishlists}/${id}/share/replace`)).data,
  /** Spoils the surprise, so only after the owner confirms. */
  marks: async (id: string): Promise<{ itemId: number; name?: string }[]> =>
    (await httpClient.get<{ itemId: number; name?: string }[]>(`${wishlists}/${id}/marks`)).data,

  shared: async (shareId: string): Promise<SharedWishlist> => (await httpClient.get<SharedWishlist>(sharedList(shareId))).data,
  mark: async (shareId: string, item: number, name: string, email?: string): Promise<SharedWishlist> =>
    (await httpClient.post<SharedWishlist>(`${sharedList(shareId)}/items/${item}/mark`, { name, email })).data,
  unmark: async (shareId: string, item: number): Promise<SharedWishlist> =>
    (await httpClient.post<SharedWishlist>(`${sharedList(shareId)}/items/${item}/unmark`)).data,
  keep: async (shareId: string, on: boolean): Promise<SharedWishlist> => {
    const path = `${wishlists}/saved/${encodeURIComponent(shareId)}`;
    return (await (on ? httpClient.post<SharedWishlist>(path) : httpClient.delete<SharedWishlist>(path))).data;
  },
};
