"use client";

import { motion, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useEffect } from "react";
import { formatPrice } from "@/lib/outfits";
import { countSpring } from "@/lib/motion";

/* ============================================================
   CountUp — an INR amount that counts to its new value.
   Rulebook: DESIGN_SYSTEM.md §E (countSpring) / §C (tabular-nums).

   The spring drives a `MotionValue<string>` that is rendered straight as the
   element's child, so React never re-renders per frame — no flicker. Under
   reduced motion the value is printed at once, with no counting.
   ============================================================ */

export function CountUp({ value, className = "" }: { value: number; className?: string }) {
  const reduced = useReducedMotion();
  const spring = useSpring(value, countSpring);
  const text = useTransform(spring, (latest) => formatPrice(Math.round(latest)));

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  if (reduced) {
    return <span className={`tabular-nums ${className}`}>{formatPrice(value)}</span>;
  }

  return <motion.span className={`tabular-nums ${className}`}>{text}</motion.span>;
}
