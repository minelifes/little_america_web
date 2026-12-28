import { isAxiosError } from "axios";
import type { CartItem } from "../api/types";

/** How many pieces are left of the products that the server refused to sell. */
export type Stock = Readonly<Record<number, number>>;

/** Undefined when the order was refused for another reason. */
export function stockFromError(error: unknown): Stock | undefined {
  if (!isAxiosError(error) || error.response?.status !== 409) return undefined;
  const list = (error.response.data as { outOfStock?: { product: number; left: number }[] } | null)?.outOfStock;
  if (!Array.isArray(list) || list.length === 0) return undefined;
  return Object.fromEntries(list.map((i) => [i.product, i.left]));
}

/** All lines of one product share its stock: variants, and what is taken for bonuses. */
const taken = (items: CartItem[], productId: number) =>
  items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.count, 0);

export function stockProblem(stock: Stock, items: CartItem[], item: CartItem): string | undefined {
  const left = stock[item.productId];
  if (left === undefined || taken(items, item.productId) <= left) return undefined;
  return left === 0 ? "Немає в наявності" : `Залишилось лише ${left} шт.`;
}

/** The most pieces that this line can have, of `max` when the stock is not known. */
export function maxInStock(stock: Stock, items: CartItem[], item: CartItem, max: number): number {
  const left = stock[item.productId];
  if (left === undefined) return max;
  return Math.min(max, item.count + Math.max(0, left - taken(items, item.productId)));
}
