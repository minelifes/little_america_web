import { useEffect } from "react";
import { useAuth } from "../auth/AuthContext";
import { useBonusBalance, useBonusInfo, useBonusProducts } from "../api/hooks";
import { useCart } from "../cart/CartContext";
import { bonusesForOrder, bonusWord } from "./bonuses";
import { maxInStock, stockProblem } from "../order/stock";
import type { CartItem } from "../api/types";

/** What of the cart is taken for bonuses, and whether the client can still take it. */
export default function useBonusCart() {
  const cart = useCart();
  const { isLoggedIn } = useAuth();
  const info = useBonusInfo();
  const { data: products } = useBonusProducts();
  const { data: wallet } = useBonusBalance();

  const items = cart.items.filter((i) => i.bonusPrice !== undefined);
  const spent = items.reduce((sum, i) => sum + i.bonusPrice! * i.count, 0);
  const balance = isLoggedIn ? wallet?.balance : undefined;
  /** Undefined until the balance is known. */
  const left = balance === undefined ? undefined : balance - spent;

  /** What the client gets for this order when it is paid. */
  const earned = bonusesForOrder(info, cart.items, cart.discount);

  // The store has changed the price since it was put into the cart.
  const { addItem } = cart;
  useEffect(() => {
    for (const item of cart.items) {
      const price = products?.find((p) => p.productId === item.productId)?.price;
      if (item.bonusPrice !== undefined && price !== undefined && price !== item.bonusPrice) {
        addItem({ ...item, bonusPrice: price });
      }
    }
  }, [products, cart.items, addItem]);

  const takenOf = (productId: number) =>
    items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.count, 0);

  /** Why this line can't be ordered now. */
  const problemOf = (item: CartItem): string | undefined => {
    const gone = stockProblem(cart.stock, cart.items, item);
    if (gone || item.bonusPrice === undefined || !info) return gone;
    if (!info.enabled) return "Бонуси зараз недоступні";
    if (!products) return undefined;
    const available = products.find((p) => p.productId === item.productId)?.available ?? 0;
    if (available === 0) return "Товар за бонуси закінчився";
    return takenOf(item.productId) > available ? `Залишилось лише ${available} шт.` : undefined;
  };

  /** The server did not take the order, because somebody was faster. */
  const outOfStock = cart.items.some((i) => stockProblem(cart.stock, cart.items, i) !== undefined);

  /** Why the order can't be made until the cart is changed. */
  const problem = outOfStock
    ? "Приберіть товари, яких немає, або зменште кількість"
    : items.length === 0
      ? undefined
      : !isLoggedIn
        ? "Увійдіть в акаунт, щоб отримати товари за бонуси"
        : items.some(problemOf)
          ? "Змініть або приберіть товари за бонуси"
          : left !== undefined && left < 0
            ? `Не вистачає ${-left} ${bonusWord(-left)}`
            : undefined;

  /** The most pieces that this line can have. */
  const maxCount = (item: CartItem): number => {
    if (item.bonusPrice === undefined) return maxInStock(cart.stock, cart.items, item, 10);
    const available = products?.find((p) => p.productId === item.productId)?.available ?? item.count;
    const more = Math.min(available - takenOf(item.productId), Math.floor((left ?? 0) / item.bonusPrice));
    return maxInStock(cart.stock, cart.items, item, item.count + Math.max(0, more));
  };

  return { items, spent, earned, balance, left, outOfStock, problem, problemOf, maxCount, takenOf };
}
