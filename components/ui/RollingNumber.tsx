"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { numberRoll } from "@/lib/motion";

/* ============================================================
   RollingNumber — a masked vertical slide between values.
   Rulebook: DESIGN_SYSTEM.md §E (numberRoll). Transform + opacity only.
   ============================================================ */

type RollingNumberProps = {
  value: number;
  className?: string;
  /** Announce changes to assistive tech (quantity steppers use "polite"). */
  live?: "polite" | "off";
};

export function RollingNumber({ value, className = "", live = "off" }: RollingNumberProps) {
  const reduced = useReducedMotion();

  // Remember where the number came from: 1 when the value grew (the new digit
  // slides up), -1 when it shrank. State — not a ref — so the comparison is a
  // legal render-phase update, guarded so it can never loop.
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState(1);
  if (previous !== value) {
    setDirection(value > previous ? 1 : -1);
    setPrevious(value);
  }

  return (
    <span
      aria-live={live}
      className={`relative inline-flex min-w-[2ch] justify-center overflow-hidden align-bottom tabular-nums ${className}`}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          initial={reduced ? { opacity: 0 } : { y: `${direction * 100}%`, opacity: 0.4 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: `${-direction * 100}%`, opacity: 0.4 }}
          transition={{ duration: numberRoll.duration, ease: numberRoll.ease }}
          className="inline-block will-change-transform"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
