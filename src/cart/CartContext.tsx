import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartItem } from "../api/types";

// Ported from lib/app/bloc/cart_bloc.dart + lib/app/models/cart.dart /
// cart_item.dart, trimmed down: no promocode/global-discount/order flow yet.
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore (private browsing / quota)
    }
  }, [items]);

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
        setItems((prev) => {
          const index = prev.findIndex((i) => sameLine(i, item));
          if (index === -1) return [...prev, { ...item, sum }];
          const next = [...prev];
          next[index] = { ...item, sum };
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
      clear: () => setItems([]),
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      toggle: () => setIsOpen((v) => !v),
    }),
    [items, isOpen],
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
