// Ported from lib/app/models/*.dart

export interface ImageModel {
  id: string;
  isMain: boolean;
  url: string;
}

export interface NewsModel {
  id: number;
  image: ImageModel;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  bg1: string;
  // A single color means a solid (90%-opacity) background; two colors mean
  // a gradient between them — see SliderItem.
  bg2?: string;
  link?: string | null;
}

export interface CategoryModel {
  id: number;
  // Parent category id — null/undefined means this is a top-level (master)
  // category. Normalized in categoryApi.getCategories() from whatever shape
  // the API actually returns (a raw `pid`, or a nested `parent` object).
  pid: number | null;
  name: string;
  createdAt: string;
  updatedAt: string;
  description: string;
  visible: boolean;
  image: ImageModel;
}

/** Raw shape as it may come back from the API, before normalization. */
export interface RawCategoryModel extends Omit<CategoryModel, "pid"> {
  pid?: number | null;
  parentId?: number | null;
  parent?: { id: number } | null;
}

export interface OptimizedProductModel {
  id: number;
  title: string;
  searchTitle: string;
  keywords: string;
  subTitle: string;
  image: string;
  content: string;
  contentDeltas: string;
  discount: number;
  shipmentSoon: boolean;
  published: boolean;
  isInStore: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  price: number;
  leftCount: number;
  /** The searched text, when the product was found by its code or barcode. Not in other lists. */
  foundCode?: string;
  foundBarcode?: string;
}

export interface PaginatedResponse<T> {
  content: T[];
  total: number;
}

// Ported from lib/app/models/product.dart — the full product-detail shape
// (as opposed to OptimizedProductModel, the lighter one used in list/grid
// views). Trimmed to the fields the product page actually renders.
export interface ProductModel {
  id: number;
  title: string;
  searchTitle: string;
  keywords: string;
  subTitle: string;
  category: CategoryModel;
  images: ImageModel[];
  content: string;
  contentDeltas: string;
  discount: number;
  isInStore: boolean;
  createdAt: string;
  updatedAt: string;
  price: number;
  /** Variants (size/color/flavor/...) the customer must pick from — empty/absent when the product has none. */
  smells?: ProductSmell[];
}

// Ported from lib/app/models/product_smell.dart — one selectable variant.
export interface ProductSmell {
  id: number;
  title: string;
}

// Ported from lib/app/models/cart_item.dart. Identity is productId + smell id
// (same as the Flutter CartItem's ==/hashCode), so the same product in two
// different variants is two separate cart lines.
export interface CartItem {
  productId: number;
  /** Selected variant, if the product has any. */
  smell?: ProductSmell;
  productTitle: string;
  productPrice: number;
  productImage: string;
  count: number;
  discount: number;
  /** 0 when it is taken for bonuses. */
  sum: number;
  /** In bonuses for one piece, only when it is taken for bonuses: then it is a line of its own. */
  bonusPrice?: number;
  /** Presents from lists of others. The server marks them after the order. */
  wishes?: WishRef[];
}

export interface WishRef {
  shareId: string;
  itemId: number;
}

// Ported from lib/app/models/token_data.dart
export interface TokenData {
  token: string;
  /** Epoch milliseconds. */
  expire: number;
}

// NOT ported from Dart — no equivalent exists. The Flutter source's
// SearchRequest (lib/app/networking/payload/requests/search_request.dart)
// has only a `text` field, and TopProductPage's filter UI is dead code (the
// icon's onPressed is a no-op and the filter panel widget tree is fully
// commented out). Backs the real POST /api/v2/product/optimized/filter
// endpoint (ProductFilterRequest on the Kotlin side) — see productApi.search
// in ./services.ts. "popularity" has no backing metric on the server yet and
// currently falls back to the same "recently added" default order as no
// sort at all.
export interface SearchFilters {
  text?: string;
  /** Products are assigned to leaf/subcategory ids, never to a parent
   * category's own id — the filter panel's tabs only show parents, so this
   * must be the parent id plus every descendant id (see
   * getSelfAndDescendantIds in ./categoryTree), not just the tapped tab's id. */
  categoryIds?: number[];
  /** brands.id is a UUID string on the backend (BrandEntity), not a number. */
  brandId?: string;
  sort?: "popularity" | "cheap" | "new" | "expensive";
  minPrice?: number;
  maxPrice?: number;
}

// NOT ported from Dart — no brand model exists in the Flutter source.
// Confirmed real shape from BrandEntity (Kotlin): id is a UUID string
// (not a number), backed by GET /api/v2/brands/ — see brandApi in ./services.ts.
export interface BrandModel {
  id: string;
  name: string;
}

// ---- Checkout / order — ported from lib/app/models/{delivery_method,client,order}.dart ----

// Ported from lib/app/models/delivery_method.dart — plain id/name pairs, not
// a real enum in the Dart source either. Non-sequential ids (3,1,2) kept
// exactly as-is for parity.
export interface DeliveryMethod {
  id: number;
  name: string;
}

// Ported from the live (non-commented-out) shape in lib/app/networking/services/np_api.dart.
export interface NPCityInfo {
  id: string;
  npRef: string;
  npDeliveryCity: string;
  title: string;
  titleRu: string;
  area: string;
}

export interface NPWarehouse {
  id: string;
  ref: string;
  title: string;
  titleRu: string;
  shortAddress: string;
  shortAddressRu: string;
  typeOfWarehouse: string;
  siteKey: string;
}

// Ported from lib/app/models/client.dart. middlename/sex/birthday are
// collected nowhere in the Dart UI either (always "" / 0) — kept only
// because the order-save endpoint expects them.
export interface ClientModel {
  name: string;
  lastname: string;
  middlename: string;
  phone: string;
  email?: string;
  npCity?: NPCityInfo;
  npWarehouse?: NPWarehouse;
  ukrpostCity?: string;
  ukrpostArea?: string;
  ukrpostDistrict?: string;
  ukrpostIndex?: string;
  sex: number;
  birthday: number;
}

// Ported from CartItem.toDetailModel() in lib/app/models/cart_item.dart.
// Note the API key is "product" (the productId), not "productId".
export interface OrderDetailModel {
  product: number;
  count: number;
  isPresent: boolean;
  promoDiscount: number;
  promocode?: string;
  /** Selected variant — both are persisted on the order line (order_product.ps_id / ps_title). */
  smellId?: number;
  smellTitle?: string;
  /** In bonuses for one piece. The server refuses the order when the price is another now. */
  bonusPrice?: number;
}

// Ported from OrderModel.toJson() in lib/app/models/order.dart — the exact
// body POSTed to /api/v2/order/web/save.
export interface OrderRequest {
  orderDetails: OrderDetailModel[];
  client: ClientModel;
  globalDiscount: number;
  promocodeId?: string;
  /** In the order they were added. The server counts the discount itself. */
  couponCodes?: string[];
  deliveryMethod: DeliveryMethod;
  desires: string;
  sum: number;
  paymentMethod: PaymentMethod;
  /** Numbers of gift certificates, in the order they were added. */
  certificates?: string[];
  /** Shown to the staff next to the order, does not change its status. */
  contactRequested: boolean;
  /** The picked one of "Мої адреси". */
  addressId?: string;
  /** Without it the server saves the first address of the client. */
  saveAddress?: boolean;
  addressTitle?: string;
  wishes?: WishRef[];
}

/** One of "Мої адреси". Without a phone it is for the client themselves. */
export interface ClientAddress {
  id: string;
  title?: string;
  name?: string;
  lastname?: string;
  middlename?: string;
  phone?: string;
  /** Nova Poshta or Ukrposhta, see order/deliveryMethods.ts. */
  deliveryService: number;
  npCity?: NPCityInfo;
  npWarehouse?: NPWarehouse;
  ukrpostIndex?: string;
  ukrpostArea?: string;
  ukrpostDistrict?: string;
  ukrpostCity?: string;
  main: boolean;
}

export type AddressRequest = Omit<ClientAddress, "id">;

export type PaymentMethod = "ONLINE" | "ON_RECEIPT";

/** `id` opens the payment of the order, so it is a secret of its customer. */
export interface SavedOrder {
  id?: string;
  number: number;
  sum: number;
  /** Without what certificates cover. 0 when there is nothing to pay. */
  toPay: number;
}

export type OnlinePaymentState = "UNPAID" | "PROCESSING" | "FAILED" | "PAID" | "REFUNDED" | "CANCELLED";

export interface OnlinePayment {
  orderId: string;
  /** A certificate has none. */
  orderNumber?: number;
  state: OnlinePaymentState;
  sum: number;
  /** The bank's page, only in the answer to `paymentApi.pay`. */
  pageUrl?: string;
  failureReason?: string;
  /** An older server does not send it. */
  isPickup?: boolean;
}

/** What an order can be paid with. */
export interface GiftCertificate {
  number: string;
  sum: number;
}

/** A gift to the confirmed email of the account. The buyer's id and email are not here. */
export interface ReceivedCertificate extends GiftCertificate {
  greeting?: string;
  /** The buyer. */
  from: string;
  used: boolean;
  /** The money was returned, nobody can use it. */
  blocked: boolean;
  usedAt?: string;
}

/** A ready text for a certificate or for its letter. */
export interface CertificateGreeting {
  id: number;
  title: string;
  text: string;
}

export interface CertificateSaleRequest {
  sum: number;
  greeting: string;
  name: string;
  lastname: string;
  phone: string;
  email: string;
  recipientEmail: string;
  letter: string;
  /** The present in somebody's list that it is. */
  wish?: WishRef;
}

/** `id` opens the certificate, so it is a secret of its buyer. */
export interface CertificateSale {
  id: string;
  sum: number;
  greeting?: string;
  state: OnlinePaymentState;
  email: string;
  recipientEmail?: string;
  /** Only after the payment. */
  number?: string;
  used: boolean;
  /** The money was returned, nobody can use it. */
  blocked: boolean;
  usedAt?: string;
  paidAt?: string;
  /** To the person, or to the buyer when there is no person. */
  sent: boolean;
  sendsLeft: number;
  /** Saved in somebody's account. */
  hasAccount: boolean;
}

// ---- Account auth (login/register/reset-password) ----
//
// NOT ported from Dart: grepped the whole Flutter source (lib/app/networking/
// services/auth_api.dart etc.) — /api/v2/auth/login exists but is never
// actually called by any screen/bloc (its response is read as an untyped
// `Map<String, dynamic>`), and there's no register/forgot-password/
// verify-code endpoint anywhere at all. The endpoints and shapes below are
// exactly what the user specified directly (not guessed). The login/register
// response was originally assumed to be just {token, expire} (TokenData's
// shape) — confirmed against the real backend to also include name/lastname.

export interface UserTokenData {
  refreshExpire?: number;
  token: string;
  /** Epoch milliseconds. */
  expire: number;
  name?: string;
  lastname?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  /** Cloudflare Turnstile widget token — see components/auth/TurnstileWidget.tsx. Empty/omitted is fine until a real site/secret key pair is configured (backend no-ops the check until then). */
  captchaToken?: string;
}

// All six fields are required by the backend (AuthController.register
// validates and rejects a request with any blank field) — RegisterScreen
// now collects lastName/middleName/phone too, not just name/email/password.
export interface RegisterRequest {
  name: string;
  lastName: string;
  middleName: string;
  /** Raw 9-digit national number, no leading 0/country code — same convention as checkout's ClientModel.phone (see order/phone.ts). */
  phone: string;
  email: string;
  password: string;
  /** Cloudflare Turnstile widget token — see LoginRequest.captchaToken. */
  captchaToken?: string;
}

// Registration no longer logs the user in directly — it now requires a
// second step (email verification, see RegisterVerifyRequest below), so
// /auth/register returns this instead of a token.
export interface RegisterResponse {
  requiresVerification: boolean;
  email: string;
  message: string;
}

// Step 2 of registration — the 6-digit code emailed after /auth/register.
// Mirrors the shape of VerifyEmailCodeRequest (forgot-password's step 2)
// but posts to a different endpoint and, on success, returns a real
// UserTokenData (logging the user in) instead of a hash.
export interface RegisterVerifyRequest {
  email: string;
  code: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface ResendVerificationResponse {
  message: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

// The "code verification" step itself (entering the code the user was
// emailed) has no Dart or screenshot precedent — the user asked for it to be
// inserted between the "enter email" and "set new password" screens, and
// gave this exact endpoint/response contract for it.
export interface VerifyEmailCodeRequest {
  email: string;
  code: string;
}

export interface VerifyEmailCodeResponse {
  valid: boolean;
  /** Short-lived proof-of-verification token, passed to resetPassword. */
  hash: string;
}

export interface ResetPasswordRequest {
  hash: string;
  password: string;
}

export interface ResetPasswordResponse {
  message: string;
}

// Phone login — a separate path from the email login above. A phone number
// alone never opens an account: a card that staff created without a password
// is reported as absent, and its owner registers with the email on that card
// (the code goes there). Without an email, a seller adds one first.
export interface CheckPhoneRequest {
  phone: string;
}

export interface CheckPhoneResponse {
  exists: boolean;
  hasPassword: boolean;
}

export interface LoginByPhoneRequest {
  phone: string;
  password: string;
  captchaToken?: string;
}

// ---- Account: profile / orders / bonuses ----
//
// NOT ported from Dart. Backed by real endpoints added to the Kotlin
// backend in this pass: GET/PUT /api/v2/client-auth/me, POST /api/v2/client-auth/change-password,
// GET /api/v2/order/web/list, GET /api/v2/order/web/{number},
// GET /api/v2/wallet, GET /api/v2/wallet/history. Shapes mirror the
// backend's CustomerOrderDto.kt / BonusTransactionDto exactly.

/** Mirrors the backend's ClientProfileDto (see ClientAuthController.kt). */
export interface UserProfile {
  id: string;
  name: string;
  lastname: string;
  middlename: string;
  email: string;
  phone: string;
  /** False after signing in only with Google or Apple. */
  hasPassword?: boolean;
  /** What opens this account besides the password. A server before 27.12.2026 doesn't tell. */
  linked?: SocialProvider[];
}

export type SocialProvider = "GOOGLE" | "APPLE";

/** What Google or Apple gave to the page. Only the server can tell if the token is real. */
export interface SocialAccount {
  provider: SocialProvider;
  token: string;
  /** Only with Apple. */
  nonce?: string;
  name?: string;
  lastName?: string;
}

/** What a new customer answered to SocialPhoneScreen. */
export interface SocialAnswers {
  name?: string;
  lastName?: string;
  phone?: string;
  withoutPhone?: boolean;
}

/** A new customer as Google or Apple describe them. */
export interface SocialDetails {
  name: string;
  lastName: string;
  email: string;
}

export interface UpdateProfileRequest {
  name?: string;
  lastName?: string;
  middleName?: string;
  phone?: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  message: string;
}

export type OrderStatus = "pending" | "shipping" | "arrived" | "done";

export interface OrderLineItem {
  title: string;
  variant: string;
  count: number;
  price: number;
  /** Relative storage path — wrap with storageImageUrl() before rendering, same as every other product image in this app. */
  image: string;
  /** In bonuses for one piece, only when it was taken for bonuses. */
  bonusPrice?: number;
}

export interface OrderSummary {
  number: string;
  items: OrderLineItem[];
  sum: number;
  status: OrderStatus;
  id?: string;
  /** Absent when the order is paid on receipt. */
  onlinePayment?: OnlinePaymentState;
}

export interface OrderDelivery {
  phone: string;
  fullName: string;
  address: string;
  declarationNumber: string;
  /** Taken in the store, then the address is empty. */
  isPickup?: boolean;
}

/** Payment breakdown of an order, also in its PDF receipt (see receiptPdf.ts).
 * `type` / cash* / card* fields come from the order's bill — null `type`
 * means there's no bill at all (e.g. a certificate covered the full sum).
 * `certificateSum` is independent of `type`: a certificate can cover part
 * of an order with the remainder paid by card/cash, so both can be
 * non-null at once. */
export interface OrderPayment {
  /** "cash_card" is one sale paid partly in cash and partly by card. */
  type: "cash" | "card" | "cash_card" | null;
  cashInput: number | null;
  cashOutput: number | null;
  cardSum: number | null;
  cardNumber: string | null;
  terminalId: string | null;
  authCode: string | null;
  rrn: string | null;
  billNumber: string | null;
  certificateSum: number | null;
}

export interface CouponDiscount {
  discountType: "PERCENT" | "AMOUNT";
  discountValue: number;
}

export interface Coupon extends CouponDiscount {
  id: number;
  code: string;
  description: string;
  image: "GIFT" | "HEARTS" | "BALLOONS" | "BAG" | "STARS";
  /** Picture uploaded by the store, shown instead of `image`. */
  imageUrl?: string;
  /** Can be used any number of times, not once. */
  reusable?: boolean;
  /** ISO-8601 instants. */
  expiresAt: string;
  usedAt?: string;
}

export interface MyCoupons {
  available: Coupon[];
  used: Coupon[];
}

export interface OrderDetail extends OrderSummary {
  /** ISO-8601 instant — format with formatUkrainianDateTime() from utils/date. */
  createdAt: string;
  bonusesEarned: number;
  /** What the order gives when it is paid or done. */
  bonusesExpected: number;
  bonusesSpent: number;
  delivery: OrderDelivery;
  /** true = placed through this storefront's checkout ("Замовлення"), false
   * = an in-store sale linked to this client by phone ("Мої покупки" — see
   * OrderEntity.online on the backend). ReceiptView uses this to hide
   * delivery/TTN UI that doesn't apply to an in-store sale. */
  isOnline: boolean;
  payment: OrderPayment;
  /** `discount` is what the coupons took off this order together, in UAH. See orderCouponText(). */
  coupon?: CouponDiscount & { code: string; discount: number };
}

/** GET /api/v2/order/web/{number}/receipt: everything the store prints on the
 * paper receipt, see receiptPdf.ts. The server leaves out what is null. */
export interface Receipt {
  number: string;
  /** The name of the store, a line each. */
  shop: string[];
  taxNumber?: string;
  seller?: string;
  /** `sum` is of the whole line. */
  lines: { title: string; count: number; sum: number; uktzed?: string }[];
  coupon?: CouponDiscount & { code: string; discount: number };
  sum: number;
  payment: Partial<OrderPayment>;
  /** Already as it is printed. */
  createdAt?: string;
  /** Absent when it is not a fiscal receipt. `checkUrl` is the text of the QR code. */
  fiscal?: { cashRegister: string; number: string; checkUrl: string };
}

export interface PagedOrders {
  items: OrderSummary[];
  page: number;
  totalPages: number;
}

export interface BonusTransaction {
  id: number;
  type: "EARNED" | "SPENT" | "RETURNED" | "TAKEN_BACK" | "EXPIRED" | "MANUAL";
  /** Negative when bonuses were taken. */
  amount: number;
  orderNumber?: number;
  comment?: string;
  /** ISO-8601 instant — format with formatUkrainianDateTime() from utils/date. */
  createdAt: string;
}

export interface WalletModel {
  balance: number;
  /** The nearest first. `until` is the last day, yyyy-MM-dd. */
  expiring: { amount: number; until: string }[];
}

/** `coins` for every `spentSum` UAH, see bonuses/bonuses.ts. */
export interface BonusInfo {
  enabled: boolean;
  spentSum: number;
  coins: number;
  /** How long they live: 0 is for ever, missing when the server doesn't say. */
  expireMonths?: number;
  /** Ids of products that give no bonuses. */
  excluded: number[];
}

/** A product that can be taken for bonuses. */
export interface BonusProduct {
  id: number;
  productId: number;
  title: string;
  subTitle: string;
  image: string;
  /** In bonuses. */
  price: number;
  available: number;
  uahPrice: number;
  /** yyyy-MM-dd */
  bestBefore?: string;
  isExpired: boolean;
  smells: ProductSmell[];
}

/** Score of a product: the average of approved reviews, 5.0 and 0 when nobody has rated it. */
export interface ProductRating {
  productId: number;
  rating: number;
  total: number;
}

/** An approved review. `createdAt` is ISO-8601. */
export interface Review {
  id: number;
  author: string;
  rating: number;
  text: string;
  createdAt: string;
}

/** One page of approved reviews, newest first, with the score of the product. */
export interface ProductReviews {
  rating: number;
  total: number;
  content: Review[];
}

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

/** What the customer wrote about the product, shown again when they edit it. */
export interface MyReview {
  rating: number;
  text: string;
  status: ReviewStatus;
}

/** "Бажанки": a list of presents the client wants. */
export interface Wishlist {
  id: string;
  title: string;
  /** An emoji. */
  icon: string;
  /** yyyy-MM-dd */
  eventDate?: string;
  /** Nobody else can open the list without it. */
  shareId?: string;
  /** Guests can mark presents. */
  marksOn: boolean;
  items: Wish[];
  /** The first name, only in lists of others. */
  owner?: string;
}

export interface Wish {
  id: number;
  productId?: number;
  smellId?: number;
  smell?: string;
  /** The product has options, and any of them fits. */
  anySmell: boolean;
  /** UAH. It is a gift certificate then. */
  certificateSum?: number;
  note?: string;
  wanted: boolean;
  /** Nothing when the store deleted the product. */
  product?: WishProduct;
  /** Never comes to the owner. */
  mark?: { mine: boolean; name?: string; bought: boolean };
  /** The owner took it off after somebody had picked it. */
  removed: boolean;
}

export interface WishProduct {
  id: number;
  title: string;
  subTitle: string;
  price: number;
  discount: number;
  image: string;
  isInStore: boolean;
  /** Only when almost nothing is left. */
  left?: number;
  /** The store sells it. */
  available: boolean;
}

export interface Wishlists {
  mine: Wishlist[];
  friends: Wishlist[];
}

export interface SharedWishlist {
  list: Wishlist;
  isOwner: boolean;
  isSaved: boolean;
  /** The store has no address to write to when a picked present runs out. */
  needsEmail?: boolean;
}

export interface WishlistRequest {
  title: string;
  icon: string;
  eventDate?: string;
}

export interface WishRequest {
  productId?: number;
  smellId?: number;
  certificateSum?: number;
  note?: string;
  wanted?: boolean;
}
