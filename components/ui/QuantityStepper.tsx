"use client";

import { Minus, Plus } from "lucide-react";
import { TAP_SCALE } from "@/lib/motion";
import { motion, useReducedMotion } from "framer-motion";
import { MAX_QTY, MIN_QTY } from "@/lib/constants";
import { RollingNumber } from "./RollingNumber";

/* ============================================================
   QuantityStepper — 44px buttons with a rolling number between them.
   Rulebook: DESIGN_SYSTEM.md §F (44×44 targets) / §C.
   ============================================================ */

type QuantityStepperProps = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  /** What is being counted, for the control's accessible name. */
  label: string;
  size?: "base" | "lg";
  className?: string;
};

export function QuantityStepper({
  value,
  onChange,
  min = MIN_QTY,
  max = MAX_QTY,
  label,
  size = "base",
  className = "",
}: QuantityStepperProps) {
  const reduced = useReducedMotion();
  const button = `inline-flex items-center justify-center rounded-btn border border-line bg-paper text-ink transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none ${
    size === "lg" ? "size-11" : "size-11"
  }`;
  const icon = size === "lg" ? "size-5" : "size-4";

  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      <motion.button
        type="button"
        aria-label={`Decrease quantity of ${label}`}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        whileTap={reduced ? undefined : { scale: TAP_SCALE }}
        className={button}
      >
        <Minus className={icon} strokeWidth={2} aria-hidden="true" />
      </motion.button>

      <RollingNumber
        value={value}
        live="polite"
        className={`h-11 min-w-11 items-center text-body font-medium ${size === "lg" ? "text-h3" : ""}`}
      />

      <motion.button
        type="button"
        aria-label={`Increase quantity of ${label}`}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        whileTap={reduced ? undefined : { scale: TAP_SCALE }}
        className={button}
      >
        <Plus className={icon} strokeWidth={2} aria-hidden="true" />
      </motion.button>
    </div>
  );
}
