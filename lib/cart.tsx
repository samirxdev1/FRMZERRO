"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * The tiniest possible cart store: a count the navbar badge and the product
 * cards share. It lives above both in the tree (see `app/page.tsx`), so an
 * "Add to cart" on a card increments the header badge with no prop drilling.
 *
 * It is deliberately not persisted and holds no line items — this is a
 * proposal, and the shape is enough to prove the interaction end to end.
 */
type CartContextValue = {
  count: number;
  addItem: (quantity?: number) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);

  const addItem = useCallback((quantity = 1) => {
    setCount((current) => current + quantity);
  }, []);

  const value = useMemo(() => ({ count, addItem }), [count, addItem]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used within <CartProvider>.");
  return value;
}
