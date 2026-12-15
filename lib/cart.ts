"use client";

/* ============================================================
   The cart store — the single source of truth for cart data and the small
   slice of UI state that rides along with it (mini-cart drawer, navbar pin,
   flying-tee flights, toasts).
   Rulebook: DESIGN_SYSTEM.md §H

   Persistence is intentionally explicit: `skipHydration` keeps the server and
   the first client render identical (an empty cart), and `hydrateCart()` pulls
   the saved state back in a client effect. Nothing renders a badge or a line
   until `hasHydrated` is true, so there is never a hydration mismatch.
   ============================================================ */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useMemo } from "react";
import {
  addLine,
  computeCart,
  setLineQty,
  type CartLine,
  type CartTotals,
} from "./cart-math";
import { DISCOUNT_CODES } from "./constants";

export const CART_STORAGE_KEY = "frmzero:cart";

/** A rect in viewport coordinates (from `getBoundingClientRect`). */
export type Rect = { left: number; top: number; width: number; height: number };

/** One flying-tee clone on its way to the navbar cart icon. */
export type Flight = {
  id: string;
  image: string;
  /** Where the clone starts (the product's image element). */
  from: Rect;
  /** Where it must end up (the navbar cart icon). */
  to: Rect;
  /** Total flight time, seconds — already speed- and slow-mo-scaled. */
  duration: number;
  /** The pick-up hold before the flight begins, seconds. */
  delay: number;
  /** Peak of the flight arc, px. */
  arc: number;
  /** The clone's held pick-up scale before it flies. */
  pickupScale: number;
  /** Rotation at pick-up / mid-flight / landing, degrees. */
  rotateFrom: number;
  rotateMid: number;
  rotateEnd: number;
  /** Opacity holds until this share of the flight, then falls to zero. */
  fadeAt: number;
};

export type Toast = {
  id: string;
  message: string;
  /** Optional inline action (e.g. "Undo"). */
  actionLabel?: string;
  action?: () => void;
  /** Auto-dismiss after this many ms. 0 keeps it until dismissed. */
  duration: number;
};

type CartStore = {
  /* --- persisted --- */
  lines: CartLine[];
  code: string | null;

  /* --- ephemeral --- */
  hasHydrated: boolean;
  miniCartOpen: boolean;
  navbarPinned: boolean;
  /** Line id that was just added — the mini cart flashes it briefly. */
  lastAddedId: string | null;
  /** Snapshot for the in-page undo, cleared on the next mutation. */
  removed: { line: CartLine; index: number } | null;
  flights: Flight[];
  toasts: Toast[];
  /** Bumped whenever a flight (or an immediate add) lands — pulses the badge. */
  landedAt: number;
  /** The navbar cart icons; flights aim at whichever one is actually visible. */
  cartIcons: HTMLElement[];

  /* --- cart actions --- */
  add: (productId: string, size: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  undoRemove: () => void;
  clear: () => void;
  applyCode: (code: string) => boolean;
  removeCode: () => void;

  /* --- UI actions --- */
  openMiniCart: () => void;
  closeMiniCart: () => void;
  toggleMiniCart: () => void;
  pinNavbar: () => void;
  unpinNavbar: () => void;
  addCartIcon: (el: HTMLElement) => void;
  removeCartIcon: (el: HTMLElement) => void;
  startFlight: (flight: Flight) => void;
  completeFlight: (id: string) => void;
  /** Bump the landing signal without a flight (reduced motion / no icon). */
  noteLanding: () => void;
  pushToast: (toast: Omit<Toast, "id">) => string;
  dismissToast: (id: string) => void;
  setHasHydrated: (value: boolean) => void;
};

let uid = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(uid += 1)}`;

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      lines: [],
      code: null,

      hasHydrated: false,
      miniCartOpen: false,
      navbarPinned: false,
      lastAddedId: null,
      removed: null,
      flights: [],
      toasts: [],
      landedAt: 0,
      cartIcons: [],

      add: (productId, size, qty = 1) =>
        set((state) => ({
          lines: addLine(state.lines, productId, size, qty),
          lastAddedId: `${productId}-${size}`,
          removed: null,
        })),

      setQty: (id, qty) => set((state) => ({ lines: setLineQty(state.lines, id, qty) })),

      remove: (id) =>
        set((state) => {
          const index = state.lines.findIndex((line) => line.id === id);
          if (index < 0) return state;
          const line = state.lines[index];
          return {
            lines: state.lines.filter((entry) => entry.id !== id),
            removed: { line, index },
          };
        }),

      undoRemove: () =>
        set((state) => {
          if (!state.removed) return state;
          const next = [...state.lines];
          next.splice(Math.min(state.removed.index, next.length), 0, state.removed.line);
          return { lines: next, removed: null };
        }),

      clear: () => set({ lines: [], code: null, removed: null, lastAddedId: null }),

      applyCode: (code) => {
        const normalized = code.trim().toUpperCase();
        if (!(normalized in DISCOUNT_CODES)) return false;
        set({ code: normalized });
        return true;
      },

      removeCode: () => set({ code: null }),

      openMiniCart: () => set({ miniCartOpen: true }),
      closeMiniCart: () => set({ miniCartOpen: false }),
      toggleMiniCart: () => set((state) => ({ miniCartOpen: !state.miniCartOpen })),

      pinNavbar: () => set({ navbarPinned: true }),
      unpinNavbar: () => set({ navbarPinned: false }),

      addCartIcon: (el) =>
        set((state) => (state.cartIcons.includes(el) ? state : { cartIcons: [...state.cartIcons, el] })),
      removeCartIcon: (el) =>
        set((state) => ({ cartIcons: state.cartIcons.filter((icon) => icon !== el) })),

      startFlight: (flight) => set((state) => ({ flights: [...state.flights, flight] })),
      // Removing the finished clone is purely visual — the landing signal is
      // bumped by the add-to-cart flow, exactly when the tee arrives.
      completeFlight: (id) =>
        set((state) => ({ flights: state.flights.filter((f) => f.id !== id) })),
      noteLanding: () => set((state) => ({ landedAt: state.landedAt + 1 })),

      pushToast: (toast) => {
        const id = nextId("toast");
        set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
        return id;
      },
      dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: CART_STORAGE_KEY,
      // Only the cart data survives a refresh — never the UI state or refs.
      partialize: (state) => ({ lines: state.lines, code: state.code }),
      // Hydrate manually from a client effect so SSR and first paint match.
      skipHydration: true,
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

/** Pull the saved cart out of localStorage. Safe to call more than once. */
export function hydrateCart(): void {
  void useCartStore.persist.rehydrate();
}

/* ---------------- Derived selectors ---------------- */

/** Every total the UI shows, recomputed only when the lines or code change. */
export function useCartTotals(): CartTotals {
  const lines = useCartStore((state) => state.lines);
  const code = useCartStore((state) => state.code);
  return useMemo(() => computeCart(lines, code), [lines, code]);
}

/** Total number of items — used by the badge. */
export function useCartCount(): number {
  return useCartStore((state) => state.lines.reduce((sum, line) => sum + line.qty, 0));
}

/** True once the saved cart has been read back in — gate any cart UI on this. */
export function useCartHydrated(): boolean {
  return useCartStore((state) => state.hasHydrated);
}

/** The landing signal — the navbar pulses the badge whenever this changes. */
export function useCartLandedAt(): number {
  return useCartStore((state) => state.landedAt);
}

/** The first registered cart icon that is actually laid out (not `display:none`). */
export function getVisibleCartIcon(): HTMLElement | null {
  return (
    useCartStore.getState().cartIcons.find((icon) => icon.getBoundingClientRect().width > 0) ?? null
  );
}
