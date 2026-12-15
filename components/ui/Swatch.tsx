"use client";

import { motion, useReducedMotion } from "framer-motion";
import { TAP_SCALE, enterTransition } from "@/lib/motion";

/* ============================================================
   Swatch — a 44px colour target with a sliding selection ring.
   Rulebook: DESIGN_SYSTEM.md §B (product colour for swatches only) / §F.
   ============================================================ */

export type SelectorSurface = "light" | "dark";

type SwatchProps = {
  colorHex: string;
  colorName: string;
  selected?: boolean;
  onClick?: () => void;
  /** Shared id so the selected ring slides between swatches. */
  indicatorId?: string;
  surface?: SelectorSurface;
  className?: string;
};

export function Swatch({
  colorHex,
  colorName,
  selected = false,
  onClick,
  indicatorId = "swatch-ring",
  surface = "light",
  className = "",
}: SwatchProps) {
  const reduced = useReducedMotion();

  const ring = surface === "dark" ? "ring-paper" : "ring-ink";
  const focus =
    surface === "dark"
      ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      : "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper";
  const dot = surface === "dark" ? "border-white/25" : "border-line";

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={colorName}
      aria-pressed={selected}
      title={colorName}
      whileTap={reduced ? undefined : { scale: TAP_SCALE }}
      className={`relative inline-flex size-11 items-center justify-center rounded-pill ${focus} ${className}`}
    >
      {selected && (
        <motion.span
          layoutId={indicatorId}
          transition={enterTransition}
          className={`absolute inset-0 rounded-pill ring-2 ${ring}`}
          aria-hidden="true"
        />
      )}
      <span
        className={`size-7 rounded-pill border ${dot}`}
        style={{ backgroundColor: colorHex }}
        aria-hidden="true"
      />
    </motion.button>
  );
}
