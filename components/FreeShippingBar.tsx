"use client";

import { motion, useReducedMotion } from "framer-motion";
import { freeShippingRemaining } from "@/lib/cart-math";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { CART_COPY } from "@/lib/content";
import { moveTransition } from "@/lib/motion";
import { formatPrice } from "@/lib/outfits";
import type { SelectorSurface } from "./ui/Swatch";

/* ============================================================
   FreeShippingBar — how far the order is from free shipping.
   Rulebook: DESIGN_SYSTEM.md §E (scaleX fill) / §C.

   The bar is a `scaleX` on a 4px track — never a width change — so it costs no
   layout. The number that matters ("Add ₹99 more") is announced politely; the
   track itself is decorative. Amounts read from `FREE_SHIPPING_THRESHOLD`.
   ============================================================ */

type FreeShippingBarProps = {
  /** Order subtotal in INR, before discount and shipping. */
  subtotal: number;
  /** `dark` flips the track and label for the mini cart's paper panel. */
  surface?: SelectorSurface;
  className?: string;
};

export function FreeShippingBar({
  subtotal,
  surface = "light",
  className = "",
}: FreeShippingBarProps) {
  const reduced = useReducedMotion();
  const remaining = freeShippingRemaining(subtotal);
  const unlocked = subtotal > 0 && remaining === 0;
  const progress = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD);

  const label = surface === "dark" ? "text-paper/70" : "text-muted";
  const track = surface === "dark" ? "bg-paper/15" : "bg-line";
  const fill = surface === "dark" ? "bg-paper" : "bg-ink";

  return (
    <div className={className}>
      <p aria-live="polite" className={`text-small ${label}`}>
        {unlocked
          ? CART_COPY.freeShippingUnlocked
          : CART_COPY.freeShippingProgress(formatPrice(remaining))}
      </p>

      <div className={`mt-2 h-1 w-full overflow-hidden rounded-pill ${track}`} aria-hidden="true">
        <motion.span
          className={`block h-full origin-left rounded-pill ${fill}`}
          initial={false}
          animate={{ scaleX: progress }}
          transition={reduced ? { duration: 0 } : moveTransition}
        />
      </div>
    </div>
  );
}
