"use client";

import { motion } from "framer-motion";
import { Check, ShoppingBag } from "lucide-react";
import { DURATION, EASE_IN_OUT } from "@/lib/motion";
import type { AddStatus } from "@/lib/use-add-to-cart";
import { LineLoader } from "./LineLoader";

/* ============================================================
   AddToCartLabel — the masked "Add to cart → Adding → Added" text swap.
   Rulebook: DESIGN_SYSTEM.md §E (masked swap, no layout shift).

   The three rows are stacked inside a fixed-height clip and slid with `y`, so
   the button never changes size. Only the current row is exposed to assistive
   tech; the change is announced politely.
   ============================================================ */

const ROWS = ["Add to cart", "Adding", "Added"] as const;

export function AddToCartLabel({
  status,
  tone = "paper",
  className = "",
}: {
  status: AddStatus;
  /** The loader's ink colour — `paper` on a dark button, `ink` on a light one. */
  tone?: "paper" | "ink";
  className?: string;
}) {
  const index = status === "idle" ? 0 : status === "adding" ? 1 : 2;

  return (
    <span
      className={`relative block h-5 overflow-hidden text-nav font-medium uppercase tracking-nav ${className}`}
    >
      <motion.span
        aria-hidden="true"
        className="block"
        initial={false}
        animate={{ y: `${(-index / ROWS.length) * 100}%` }}
        transition={{ duration: DURATION.fast, ease: EASE_IN_OUT }}
      >
        <span className="flex h-5 items-center justify-center gap-2">
          <ShoppingBag className="size-4" strokeWidth={1.75} aria-hidden="true" />
          {ROWS[0]}
        </span>
        <span className="flex h-5 items-center justify-center">
          <LineLoader tone={tone} />
        </span>
        <span className="flex h-5 items-center justify-center gap-2">
          <Check className="size-4" strokeWidth={2} aria-hidden="true" />
          {ROWS[2]}
        </span>
      </motion.span>

      <span className="sr-only" aria-live="polite">
        {ROWS[index]}
      </span>
    </span>
  );
}
