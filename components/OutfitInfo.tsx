"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatPrice, type Outfit } from "@/lib/outfits";
import { DURATION, EASE_OUT_EXPO, TAP_SCALE } from "@/lib/motion";

const ALL_TSHIRTS_HREF = "/collections/oversized";

const primaryButton =
  "group inline-flex h-12 w-full items-center justify-center gap-3 rounded-btn bg-paper px-6 text-nav font-medium uppercase text-ink transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-paper/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink lg:h-11 lg:w-auto";

const textLink =
  "inline-flex min-h-11 items-center text-nav font-medium uppercase text-paper/70 transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink";

/**
 * The outfit details. Rendered as real text (never an image) and wrapped in a
 * single polite live region so the outfit name is announced when it swaps.
 *
 * The masked block is keyed by outfit, so it slides up on every change. The
 * action links live *outside* that keyed block: they update in place, which
 * keeps "Shop this look" focusable while the timeline advances.
 */
export default function OutfitInfo({ outfit }: { outfit: Outfit }) {
  const reduced = useReducedMotion();

  const slide = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 } }
    : { initial: { y: "110%" }, animate: { y: "0%" } };

  return (
    <div aria-live="polite" className="w-full text-paper">
      <div className="overflow-hidden">
        <motion.div
          key={outfit.id}
          initial={slide.initial}
          animate={slide.animate}
          transition={{ duration: reduced ? DURATION.fast : DURATION.slow, ease: EASE_OUT_EXPO }}
        >
          <p className="hidden text-nav font-medium uppercase tracking-nav text-paper/70 lg:block">
            {outfit.category}
          </p>

          <h2 className="text-h3 uppercase lg:mt-3 lg:text-h1">{outfit.name}</h2>

          <div className="mt-2 flex items-center justify-center gap-3 lg:mt-5 lg:justify-start">
            <span
              aria-hidden="true"
              className="size-4 shrink-0 rounded-[3px] border border-paper/25 lg:size-5"
              style={{ backgroundColor: outfit.colorHex }}
            />
            <span className="text-small text-paper/70">{outfit.colorName}</span>
            <span className="text-small font-medium lg:text-h3">
              {formatPrice(outfit.price)}
            </span>
          </div>
        </motion.div>
      </div>

      <div className="mt-4 lg:mt-8">
        <motion.div whileTap={{ scale: TAP_SCALE }} className="w-full lg:w-auto">
          <Link href={outfit.href} className={primaryButton}>
            Shop this look
            <ArrowRight
              className="size-4 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] group-hover:translate-x-1 motion-reduce:transition-none"
              strokeWidth={2}
              aria-hidden="true"
            />
          </Link>
        </motion.div>

        <div className="mt-3 hidden lg:mt-5 lg:block">
          <Link href={ALL_TSHIRTS_HREF} className={`group ${textLink}`}>
            <span className="relative inline-block">
              View all T-Shirts
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover:scale-x-100 motion-reduce:transition-none"
              />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
