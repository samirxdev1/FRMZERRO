"use client";

import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { useEffect } from "react";
import { EASE_IN_OUT, shake } from "@/lib/motion";
import type { SelectorSurface } from "./Swatch";

/* ============================================================
   SizeSelector — 44px chips with a filled, sliding selected state.
   Rulebook: DESIGN_SYSTEM.md §F (targets, focus) / §E (shake, layoutId).
   ============================================================ */

type SizeSelectorProps = {
  sizes: string[];
  value: string | null;
  onChange: (size: string) => void;
  /** Small eyebrow above the row. */
  label: string;
  /** Used for the group's accessible name and the indicator's layoutId. */
  name: string;
  error?: boolean;
  errorMessage?: string;
  /** Increment to replay the shake on every failed attempt. */
  shakeKey?: number;
  surface?: SelectorSurface;
  className?: string;
};

export function SizeSelector({
  sizes,
  value,
  onChange,
  label,
  name,
  error = false,
  errorMessage = "Select a size",
  shakeKey = 0,
  surface = "light",
  className = "",
}: SizeSelectorProps) {
  const reduced = useReducedMotion();
  const controls = useAnimationControls();

  useEffect(() => {
    if (!error || shakeKey === 0 || reduced) return;
    controls.start({ x: [...shake.x], transition: { duration: shake.duration, ease: shake.ease } });
  }, [error, shakeKey, reduced, controls]);

  const eyebrow =
    surface === "dark"
      ? "text-nav font-medium uppercase tracking-nav text-paper/70"
      : "text-nav font-medium uppercase tracking-nav text-muted";

  const chipBase =
    "relative isolate inline-flex h-11 min-w-11 items-center justify-center rounded-btn px-3 text-nav font-medium uppercase tracking-nav transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] focus-visible:outline-none motion-reduce:transition-none";

  const chipRest =
    surface === "dark"
      ? "border border-white/25 text-paper hover:border-paper focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      : "border border-line text-ink hover:border-ink focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

  const indicator = surface === "dark" ? "bg-paper" : "bg-ink";
  const selectedText = surface === "dark" ? "text-ink" : "text-paper";

  const errorText = surface === "dark" ? "text-paper" : "text-accent";
  const idleText = surface === "dark" ? "text-paper/70" : "text-muted";

  return (
    <div className={className}>
      <span className={eyebrow}>{label}</span>

      <motion.div
        animate={controls}
        role="radiogroup"
        aria-label={name}
        aria-invalid={error || undefined}
        className="mt-2 flex flex-wrap gap-2"
      >
        {sizes.map((size) => {
          const selected = size === value;
          return (
            <button
              key={size}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(size)}
              className={`${chipBase} ${selected ? "" : chipRest}`}
            >
              {selected && (
                <motion.span
                  layoutId={`size-indicator-${name}`}
                  transition={{ duration: 0.2, ease: EASE_IN_OUT }}
                  className={`absolute inset-0 -z-10 rounded-btn ${indicator}`}
                  aria-hidden="true"
                />
              )}
              <span className={selected ? selectedText : ""}>{size}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Announced politely so screen readers hear "Select a size". */}
      <p aria-live="polite" className={`mt-2 min-h-5 text-small ${error ? errorText : idleText}`}>
        {error ? errorMessage : ""}
      </p>
    </div>
  );
}
