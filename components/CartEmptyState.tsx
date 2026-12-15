"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { CART_COPY } from "@/lib/content";
import { DURATION, EASE_OUT_EXPO } from "@/lib/motion";
import { buttonClasses } from "./ui/Button";

/* ============================================================
   CartEmptyState — the tee that draws itself when there is nothing to show.
   Rulebook: DESIGN_SYSTEM.md §E (clip-path / draw-in reveals) / §C.

   The outline is drawn with `pathLength` (never a stroke-dasharray guess), so it
   reads as a single deliberate stroke. `compact` drops the body copy for the
   mini cart's narrow panel.
   ============================================================ */

/** The same tee outline the icon set uses, so the drawing matches the brand. */
const TEE_PATH =
  "M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z";

type CartEmptyStateProps = {
  /** The mini cart uses the smaller, copy-free treatment. */
  compact?: boolean;
  /** Called when the CTA is followed, so a drawer can close itself. */
  onCta?: () => void;
  /** Where the CTA goes — the cart page sends it back to the product section. */
  href?: string;
  className?: string;
};

export function CartEmptyState({
  compact = false,
  onCta,
  href = "/collections/t-shirts",
  className = "",
}: CartEmptyStateProps) {
  const reduced = useReducedMotion();

  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      <motion.svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.1}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={compact ? "size-16 text-line" : "size-24 text-line"}
        aria-hidden="true"
      >
        <motion.path
          d={TEE_PATH}
          initial={reduced ? { opacity: 0 } : { pathLength: 0, opacity: 0 }}
          animate={reduced ? { opacity: 1 } : { pathLength: 1, opacity: 1 }}
          transition={
            reduced
              ? { duration: DURATION.fast }
              : { duration: DURATION.slow, ease: EASE_OUT_EXPO, delay: DURATION.fast }
          }
        />
      </motion.svg>

      <h2 className={`mt-6 font-medium ${compact ? "text-body" : "text-h3"}`}>
        {CART_COPY.emptyTitle}
      </h2>

      {!compact && (
        <p className="mt-3 max-w-md text-body text-muted">{CART_COPY.emptyBody}</p>
      )}

      <Link
        href={href}
        onClick={onCta}
        className={`${buttonClasses("primary", compact ? "mt-4 w-full" : "mt-6")} active:scale-[0.97] motion-reduce:active:scale-100`}
      >
        {CART_COPY.emptyCta}
      </Link>
    </div>
  );
}
