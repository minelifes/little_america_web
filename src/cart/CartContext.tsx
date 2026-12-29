import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "../auth/AuthContext";
import { countCoupons, type CountedCoupon } from "../coupons/coupon";
import { coverWith } from "../certificates/certificate";
import { keepCheckoutDraft } from "../order/draft";
import type { Stock } from "../order/stock";
import { joinWishes } from "../wishlists/wishlists";
import type { CartItem, Coupon, GiftCertificate } from "../api/types";

// Ported from lib/app/bloc/cart_bloc.dart + lib/app/models/cart.dart /
// cart_item.dart, trimmed down: no order flow.
// Item identity is productId + smell (variant) id, same as the Flutter
// CartItem's ==/hashCode. Persisted to localStorage the same way CartModel
// persists to SharedPreferences.
const STORAGE_KEY = "Cart";

type CartKey = Pick<CartItem, "productId" | "smell" | "bonusPrice">;

interface CartContextValue {
  items: CartItem[];
  /** Number of distinct line items — matches the Flutter cart badge, which shows cartItems.length, not total quantity. */
  count: number;
  /**
   * With a `smellId` (a number, or `null` for "no variant"): exact line match.
   * Without it (`undefined`): true if ANY variant of the product is in the cart.
   * Only what is bought for money: the same product can also be taken for bonuses.
   */
  isInCart: (productId: number, smellId?: number | null) => boolean;
  addItem: (item: Omit<CartItem, "sum">) => void;
  removeItem: (item: CartKey) => void;
  changeCount: (item: CartKey, count: number) => void;
  clear: () => void;
  /** What the server refused to sell the last time. Gone after a reload, the server checks every order anyway. */
  stock: Stock;
  setStock: (stock: Stock) => void;
  /** What is bought for money, before the coupons. */
  subtotal: number;
  /** In the order they were added. Only for a signed-in client, gone after a reload. */
  coupons: CountedCoupon[];
  /** What all the coupons take off. */
  discount: number;
  addCoupon: (coupon: Coupon) => void;
  removeCoupon: (code: string) => void;
  /** Gift certificates that pay for the order, for guests too. Only while there is something to pay for. Gone after a reload. */
  certificates: GiftCertificate[];
  addCertificate: (certificate: GiftCertificate) => void;
  removeCertificate: (number: string) => void;
  /** What the certificates pay, after the coupons. */
  covered: number;
  /** What is left for money. */
  toPay: number;
  /** Cart drawer open state — lives here (rather than local Header state) so any CartButton instance can toggle the single drawer rendered in Header. */
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readInitialItems(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function calculateSum(item: Omit<CartItem, "sum">, count: number): number {
  return item.bonusPrice === undefined ? item.productPrice * ((100 - item.discount) / 100) * count : 0;
}

function sameLine(a: CartKey, b: CartKey): boolean {
  return (
    a.productId === b.productId &&
    (a.smell?.id ?? null) === (b.smell?.id ?? null) &&
    (a.bonusPrice === undefined) === (b.bonusPrice === undefined)
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(readInitialItems);
  const [isOpen, setIsOpen] = useState(false);
  const [stock, setStock] = useState<Stock>({});
  const [added, setAdded] = useState<Coupon[]>([]);
  const [certificates, setCertificates] = useState<GiftCertificate[]>([]);
  const { isLoggedIn } = useAuth();

  // What one client added is not for the next one.
  useEffect(() => {
    if (isLoggedIn) return;
    keepCheckoutDraft(null);
    setAdded([]);
    setCertificates([]);
  }, [isLoggedIn]);

  const subtotal = items.reduce((sum, i) => sum + i.sum, 0);
  const coupons = useMemo(() => (isLoggedIn ? countCoupons(added, subtotal) : []), [added, subtotal, isLoggedIn]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore (private browsing / quota)
    }
  }, [items]);

  const discount = Math.round(coupons.reduce((sum, c) => sum + c.discount, 0) * 100) / 100;
  const { covered, toPay } = coverWith(certificates, subtotal - discount);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.length,
      isInCart: (productId, smellId) =>
        items.some(
          (i) =>
            i.bonusPrice === undefined && i.productId === productId && (smellId === undefined || (i.smell?.id ?? null) === smellId),
        ),
      addItem: (item) => {
        const sum = calculateSum(item, item.count);
        // Its page has just shown it in stock.
        setStock(({ [item.productId]: _, ...others }) => others);
        setItems((prev) => {
          const index = prev.findIndex((i) => sameLine(i, item));
          if (index === -1) return [...prev, { ...item, sum }];
          const next = [...prev];
          // A present for somebody joins what is there already.
          const wishes = joinWishes(prev[index].wishes, item.wishes);
          const count = item.wishes ? Math.max(prev[index].count, wishes.length) : item.count;
          next[index] = { ...item, count, sum: calculateSum(item, count), ...(wishes.length > 0 && { wishes }) };
          return next;
        });
      },
      removeItem: (item) => {
        setItems((prev) => prev.filter((i) => !sameLine(i, item)));
      },
      changeCount: (item, count) => {
        setItems((prev) =>
          prev.map((i) =>
            sameLine(i, item) ? { ...i, count, sum: calculateSum(i, count) } : i,
          ),
        );
      },
      clear: () => {
        setItems([]);
        setStock({});
        setAdded([]);
        setCertificates([]);
      },
      stock,
      setStock,
      subtotal,
      coupons,
      discount,
      addCoupon: (coupon) => setAdded((prev) => [...prev.filter((c) => c.code !== coupon.code), coupon]),
      removeCoupon: (code) => setAdded((prev) => prev.filter((c) => c.code !== code)),
      certificates: subtotal > 0 ? certificates : [],
      addCertificate: (certificate) =>
        setCertificates((prev) => [...prev.filter((c) => c.number !== certificate.number), certificate]),
      removeCertificate: (number) => setCertificates((prev) => prev.filter((c) => c.number !== number)),
      covered,
      toPay,
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      toggle: () => setIsOpen((v) => !v),
    }),
    [items, stock, isOpen, subtotal, coupons, discount, certificates, covered, toPay],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}

/** Stable React key for a cart line. */
export function cartItemKey(item: CartKey): string {
  return `${item.productId}:${item.smell?.id ?? "none"}${item.bonusPrice === undefined ? "" : ":bonus"}`;
}
