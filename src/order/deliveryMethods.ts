import type { DeliveryMethod, PaymentMethod } from "../api/types";

// Ported from lib/app/models/delivery_method.dart — plain id/name constants,
// not a real enum in the Dart source either. Order kept exactly as the
// dropdown lists them there: Самовивіз, Нова Пошта, Укрпошта (non-sequential
// ids 3, 1, 2 — preserved for parity even though it looks odd).
export const SELF_PICKUP_ID = 3;
export const NOVA_POST_ID = 1;
export const UKR_POST_ID = 2;

export const PICKUP_ADDRESS = "Самовивіз з магазину: м. Луцьк, вул. Богдана Хмельницького 40а/1";

export const DELIVERY_METHODS: DeliveryMethod[] = [
  { id: SELF_PICKUP_ID, name: "Самовивіз з магазину (м. Луцьк)" },
  { id: NOVA_POST_ID, name: "Нова Пошта" },
  { id: UKR_POST_ID, name: "Укрпошта" },
];

/** Ukrposhta parcels are sent only when paid in full (see AboutDeliveryPayment.tsx). */
export const canPayOnReceipt = (methodId: number | null): boolean => methodId !== UKR_POST_ID;

/** The chosen way to pay, or the default one: in the store for a pickup, online for a parcel. */
export const paymentFor = (methodId: number | null, chosen: PaymentMethod | null): PaymentMethod => {
  if (!canPayOnReceipt(methodId)) return "ONLINE";
  return chosen ?? (methodId === SELF_PICKUP_ID ? "ON_RECEIPT" : "ONLINE");
};

/** A pickup has its own default, so the choice made for a parcel is not kept for it, and the other way round. */
export const keptPayment = (from: number | null, to: number | null, chosen: PaymentMethod | null): PaymentMethod | null =>
  from !== to && (from === SELF_PICKUP_ID || to === SELF_PICKUP_ID) ? null : chosen;

/** Vadym's wording, the same as on the delivery page (AboutDeliveryPayment.tsx). */
export const CASH_ON_DELIVERY_NOTE = "Передоплата, ми зв’яжемося з вами і надішлемо всі деталі.";

/** Cash on delivery is for Nova Poshta. In the store the client just pays for the order. */
export const isCashOnDelivery = (methodId: number | null, payment: PaymentMethod): boolean =>
  methodId === NOVA_POST_ID && payment === "ON_RECEIPT";
