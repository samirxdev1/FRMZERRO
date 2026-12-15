"use client";

import { motion, useReducedMotion } from "framer-motion";
import { EASE_IN_OUT } from "@/lib/motion";

/* ============================================================
   LineLoader — a small indeterminate activity line.
   Rulebook: DESIGN_SYSTEM.md §E (animate transform, never width).

   Drawn entirely with `scaleX` on a full-width bar, so it never triggers
   layout. `tone` picks the ink colour of the loader's surface: `paper` on a
   dark button, `ink` on a light one.
   ============================================================ */

export function LineLoader({
  className = "",
  tone = "paper",
}: {
  className?: string;
  tone?: "paper" | "ink";
}) {
  const reduced = useReducedMotion();
  const track = tone === "paper" ? "bg-paper/30" : "bg-ink/20";
  const bar = tone === "paper" ? "bg-paper" : "bg-ink";

  return (
    <span
      aria-hidden="true"
      className={`block h-0.5 w-10 overflow-hidden rounded-pill ${track} ${className}`}
    >
      <motion.span
        className={`block h-full w-full origin-left rounded-pill ${bar}`}
        animate={reduced ? { scaleX: 1 } : { scaleX: [0, 1, 0] }}
        transition={
          reduced
            ? { duration: 0 }
            : { duration: 0.7, repeat: Infinity, ease: EASE_IN_OUT, repeatType: "loop" }
        }
      />
    </span>
  );
}
