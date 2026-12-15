"use client";

import { useReducedMotion } from "framer-motion";
import { useCallback, useRef, useState } from "react";
import { getVisibleCartIcon, useCartStore, type Rect } from "./cart";
import { addToCart as addToCartTiming } from "./motion";
import { getProduct } from "./products";

/* ============================================================
   useAddToCart — the one add-to-cart flow, shared by the product cards, the
   colour spotlight and any future button.  Rulebook: DESIGN_SYSTEM.md §E.

   Order: validate the size → "Adding" for a deliberate minimum → commit to the
   store → fly the clone to the navbar cart icon. The landing itself (badge
   pulse, icon nudge, drawer) is handled by the navbar, which reacts to the
   store's landing signal — so it works with or without a flight.
   ============================================================ */

export type AddStatus = "idle" | "adding" | "added";

export type AddToCartOptions = {
  productId: string;
  /** The chosen size — `null` when nothing is selected. */
  size: string | null;
  /** The image element the clone flies from. */
  source?: HTMLElement | null;
};

export type AddToCart = {
  status: AddStatus;
  /** True while "Adding" is up — buttons go `aria-disabled`. */
  busy: boolean;
  /** True after a failed attempt, until a size is chosen. */
  sizeError: boolean;
  /** Bumped on each failed attempt so the size selector replays its shake. */
  shakeKey: number;
  add: (options: AddToCartOptions) => void;
  /** Called when the user picks a size, to clear the helper text. */
  clearSizeError: () => void;
};

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let flightUid = 0;
const nextFlightId = () => `flight-${Date.now().toString(36)}-${(flightUid += 1)}`;

/**
 * The cart icon's resting rect, even while the navbar is mid-slide. The header
 * only ever translates on Y and always rests at top 0, so the icon's offset
 * inside the header is constant — measuring it makes the flight target correct
 * whether the bar is currently shown, retracted or animating back in.
 */
function cartIconTarget(icon: HTMLElement): Rect | null {
  const rect = icon.getBoundingClientRect();
  if (rect.width === 0) return null;

  const header = icon.closest("header");
  const headerTop = header ? header.getBoundingClientRect().top : 0;
  const left = rect.left;

  if (left < 0 || left + rect.width > window.innerWidth) return null;

  return { left, top: rect.top - headerTop, width: rect.width, height: rect.height };
}

export function useAddToCart(): AddToCart {
  const reduced = useReducedMotion();
  const [status, setStatus] = useState<AddStatus>("idle");
  const [sizeError, setSizeError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  // Each attempt gets a number; only the latest one may drive the label back.
  const generation = useRef(0);

  const clearSizeError = useCallback(() => setSizeError(false), []);

  const add = useCallback(
    ({ productId, size, source }: AddToCartOptions) => {
      if (!size) {
        setSizeError(true);
        setShakeKey((key) => key + 1);
        return;
      }

      setSizeError(false);
      const run = (generation.current += 1);
      setStatus("adding");

      void (async () => {
        // Minimum "Adding" window — also the earliest a flight can launch.
        await delay(addToCartTiming.minAddingMs);

        const store = useCartStore.getState();
        store.add(productId, size);

        const product = getProduct(productId);
        const from = source?.getBoundingClientRect();
        const icon = getVisibleCartIcon();
        const to = icon ? cartIconTarget(icon) : null;
        const canFly = !reduced && product !== undefined && from !== undefined && to !== null;

        if (canFly) {
          store.pinNavbar();
          store.startFlight({
            id: nextFlightId(),
            image: product.image,
            from: { left: from.left, top: from.top, width: from.width, height: from.height },
            to,
          });
        } else if (!reduced) {
          // Nothing to fly to — skip the flight and land at once.
          store.noteLanding();
        }

        if (run === generation.current) setStatus("added");
        await delay(addToCartTiming.addedMs);
        if (run === generation.current) setStatus("idle");
      })();
    },
    [reduced],
  );

  return { status, busy: status === "adding", sizeError, shakeKey, add, clearSizeError };
}
