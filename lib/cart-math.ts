/* ============================================================
   Cart maths — pure, framework-free functions the store and the cart page
   both read. Kept separate so they can be unit-tested without a DOM or
   Zustand (see lib/cart-math.test.ts).
   Rulebook: DESIGN_SYSTEM.md §H
   ============================================================ */

import {
  DISCOUNT_CODES,
  FREE_SHIPPING_THRESHOLD,
  MAX_QTY,
  MIN_QTY,
  SHIPPING_FEE,
} from "./constants";
import { getProduct } from "./products";

export type CartLine = {
  /** `${productId}-${size}` — the cart's identity for a line. */
  id: string;
  productId: string;
  size: string;
  qty: number;
};

/** The line id for a product + size pair. */
export function lineKey(productId: string, size: string): string {
  return `${productId}-${size}`;
}

/** Keep a quantity inside the store's allowed band. */
export function clampQty(qty: number): number {
  return Math.min(MAX_QTY, Math.max(MIN_QTY, Math.round(qty)));
}

/**
 * Add (or merge) a line. Adding the same product and size increases quantity;
 * everything stays within `MIN_QTY…MAX_QTY`.
 */
export function addLine(
  lines: CartLine[],
  productId: string,
  size: string,
  qty = 1,
): CartLine[] {
  const id = lineKey(productId, size);
  const existing = lines.find((line) => line.id === id);

  if (existing) {
    return lines.map((line) =>
      line.id === id ? { ...line, qty: clampQty(line.qty + qty) } : line,
    );
  }

  return [...lines, { id, productId, size, qty: clampQty(qty) }];
}

/** Set a line's quantity; a quantity at or below 0 removes the line. */
export function setLineQty(lines: CartLine[], id: string, qty: number): CartLine[] {
  if (qty <= 0) return lines.filter((line) => line.id !== id);
  return lines.map((line) => (line.id === id ? { ...line, qty: clampQty(qty) } : line));
}

export type CartTotals = {
  /** Sum of every line, before any discount. */
  subtotal: number;
  /** Rupee amount taken off by the applied code (0 when none applies). */
  discount: number;
  /** Shipping fee, or 0 once the free-shipping threshold is reached. */
  shipping: number;
  /** What the customer pays: subtotal − discount + shipping. */
  total: number;
  /** Total number of items (sum of quantities). */
  count: number;
};

/**
 * Every number the cart shows, derived in one place so the mini cart, the cart
 * page and the tests can never disagree.
 */
export function computeCart(lines: CartLine[], code: string | null): CartTotals {
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => {
    const product = getProduct(line.productId);
    return sum + (product ? product.price * line.qty : 0);
  }, 0);

  const percent = code ? DISCOUNT_CODES[code] ?? 0 : 0;
  const discount = Math.round((subtotal * percent) / 100);

  // Free shipping once the threshold is met; an empty cart is never charged.
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  const total = Math.max(0, subtotal - discount + shipping);

  return { subtotal, discount, shipping, total, count };
}

/** How much more is needed to unlock free shipping (0 once reached). */
export function freeShippingRemaining(subtotal: number): number {
  return Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
}
