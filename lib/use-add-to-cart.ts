"use client";

import { animate, useReducedMotion } from "framer-motion";
import { useCallback, useRef, useState } from "react";
import { getVisibleCartIcon, useCartStore, type Rect } from "./cart";
import { AUTO_OPEN_MINI_CART } from "./constants";
import { addToCartTimings, EASE_OUT_EXPO, flightDuration } from "./motion";
import { getProduct } from "./products";

/* ============================================================
   useAddToCart — the one add-to-cart flow, shared by the product cards, the
   colour spotlight and the product page.  Rulebook: DESIGN_SYSTEM.md §E.

   One staged, imperatively-animated timeline, awaited as a single promise:

     1 · Press   the tee lifts as the label swaps to "Adding"
     2 · Pick up a fixed clone appears exactly over the source; the source
                 image vanishes on the same frame, so the tee never doubles
     3 · Flight  the clone arcs to the navbar cart icon
     4 · Land    the store commits (inside `try/finally`) as the tee arrives,
                 which pulses the badge and rolls its number
     5 · Settle  the source fades back, the button reads "Added", the mini
                 cart opens and the new line is outlined

   The landing itself (badge pulse, icon nudge, navbar unpin) is driven by the
   store's landing signal, so it works with or without a flight.
   ============================================================ */

export type AddStatus = "idle" | "adding" | "added";

export type AddToCartOptions = {
  productId: string;
  /** The chosen size — `null` when nothing is selected. */
  size: string | null;
  /** How many of this size to add. Defaults to one. */
  qty?: number;
  /** The element the clone flies from (its `<img>` is what actually leaves). */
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

const clamp = (min: number, max: number, value: number) => Math.min(Math.max(value, min), max);

let flightUid = 0;
const nextFlightId = () => `flight-${Date.now().toString(36)}-${(flightUid += 1)}`;

/** Dev-only `?slowmo=3` — stretches the whole sequence. Ignored in production. */
function devSlowmo(): number {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return 1;
  const value = Number(new URLSearchParams(window.location.search).get("slowmo"));
  return Number.isFinite(value) && value > 0 ? value : 1;
}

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

/** The image element inside a card / spotlight that actually leaves the page. */
function sourceImage(source: HTMLElement | null | undefined): HTMLImageElement | null {
  if (!source) return null;
  return source instanceof HTMLImageElement ? source : source.querySelector("img");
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
    ({ productId, size, qty = 1, source }: AddToCartOptions) => {
      if (!size) {
        setSizeError(true);
        setShakeKey((key) => key + 1);
        return;
      }

      setSizeError(false);
      const run = (generation.current += 1);
      const t = addToCartTimings(devSlowmo());
      const store = useCartStore.getState();

      setStatus("adding");
      // Pinned from the first press until 1.5s after the tee lands.
      store.pinNavbar();

      void (async () => {
        const product = getProduct(productId);
        const from = source?.getBoundingClientRect();
        const icon = getVisibleCartIcon();
        const to = icon ? cartIconTarget(icon) : null;
        const img = sourceImage(source);
        const canFly = !reduced && product !== undefined && from !== undefined && to !== null;

        if (!canFly || !product || !from || !to) {
          // Reduced motion, or a missing rect: no flight — hold "Adding" for a
          // beat, commit, then land in place.
          await delay(reduced ? t.reducedAdding * 1000 : 0);

          try {
            store.add(productId, size, qty);
          } finally {
            store.noteLanding();
          }

          if (run === generation.current) setStatus("added");
          if (AUTO_OPEN_MINI_CART) useCartStore.getState().openMiniCart();

          await delay(t.addedMs);
          if (run === generation.current) setStatus("idle");
          return;
        }

        // 1 · Press — the tee lifts (transform only) as the label changes.
        if (img) {
          void animate(
            img,
            { scale: [1, t.pressScale], y: [0, -t.pressLift] },
            { duration: t.press, ease: EASE_OUT_EXPO },
          );
        }
        await delay(t.press * 1000);

        // 2 · Pick up — the clone mounts exactly over the source rect, and the
        // source image is hidden in the same frame so there is never a double.
        const distance = Math.hypot(
          to.left + to.width / 2 - (from.left + from.width / 2),
          to.top + to.height / 2 - (from.top + from.height / 2),
        );
        const duration = flightDuration(distance, t);

        store.startFlight({
          id: nextFlightId(),
          image: product.image,
          from: { left: from.left, top: from.top, width: from.width, height: from.height },
          to,
          duration,
          delay: t.pickup,
          arc: clamp(t.arc.min, t.arc.max, distance * t.arc.factor),
          pickupScale: t.pickupScale,
          rotateFrom: t.pickupRotate,
          rotateMid: t.rotate.mid,
          rotateEnd: t.rotate.end,
          fadeAt: t.fadeAt,
        });
        if (img) img.style.opacity = "0";
        await delay(t.pickup * 1000);

        // 3 · Flight → 4 · Land. The store commits as the tee arrives, inside
        // `try/finally` so an interrupt or unmount can never lose the add.
        await delay(duration * 1000);
        try {
          store.add(productId, size, qty);
        } finally {
          store.noteLanding();
        }

        // 5 · Settle — the button reads "Added", the drawer opens, the source
        // tee fades back in.
        await delay(t.settle * 1000);
        if (run === generation.current) {
          setStatus("added");
          if (AUTO_OPEN_MINI_CART) useCartStore.getState().openMiniCart();
        }
        if (img) {
          void animate(
            img,
            { opacity: [0, 1], scale: 1, y: 0 },
            { duration: t.settleFade, ease: EASE_OUT_EXPO },
          );
        }

        await delay(t.addedMs);
        if (run === generation.current) setStatus("idle");
      })();
    },
    [reduced],
  );

  return { status, busy: status === "adding", sizeError, shakeKey, add, clearSizeError };
}
