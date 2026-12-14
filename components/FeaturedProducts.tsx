"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { cardContainer, maskUp, revealItem } from "@/lib/motion";
import { PRODUCTS } from "@/lib/products";

/** Reveal once, a little before the section reaches the fold. */
const VIEWPORT = { once: true, margin: "-80px" } as const;

/**
 * The product grid that slides up after the pinned hero.
 *
 * One `whileInView` container drives everything: the header reveals first (each
 * line masked and sliding up), then the cards stagger in 0.08s apart via the
 * nested `cardContainer` / `cardReveal` pair. All motion collapses to a plain
 * fade under `prefers-reduced-motion`.
 */
export default function FeaturedProducts() {
  const reduced = useReducedMotion();

  return (
    <section className="bg-paper py-16 text-ink lg:py-24">
      <div className="mx-auto w-full max-w-content px-4 md:px-8 lg:px-12">
        <motion.div variants={cardContainer} initial="hidden" whileInView="show" viewport={VIEWPORT}>
          {/* Header — left aligned, each line masked on the way in. */}
          <motion.div
            variants={cardContainer}
            className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4"
          >
            <div className="max-w-xl">
              <div className="overflow-hidden">
                <motion.p
                  variants={revealItem(reduced, maskUp)}
                  className="text-nav font-medium uppercase tracking-nav text-muted"
                >
                  New Drop
                </motion.p>
              </div>
              <div className="mt-2 overflow-hidden">
                <motion.h2
                  variants={revealItem(reduced, maskUp)}
                  className="text-h2 lg:text-h1"
                >
                  Built to be worn loud.
                </motion.h2>
              </div>
              <div className="mt-3 overflow-hidden">
                <motion.p
                  variants={revealItem(reduced, maskUp)}
                  className="text-body text-muted"
                >
                  Heavyweight cotton, boxy cuts and colours that hold. Cut for the
                  street, made to be seen.
                </motion.p>
              </div>
            </div>

            <div className="overflow-hidden">
              <motion.div variants={revealItem(reduced, maskUp)}>
                <Link
                  href="/collections/t-shirts"
                  className="group inline-flex min-h-11 items-center gap-2 rounded-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                >
                  <span className="relative inline-block text-nav font-medium uppercase tracking-nav">
                    View all T-Shirts
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover:scale-x-100 motion-reduce:transition-none"
                    />
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-in-out)] group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                </Link>
              </motion.div>
            </div>
          </motion.div>

          {/* Grid — 2 cols on tablet/mobile, 3 from `lg`, 4 from `xl`. */}
          <motion.ul
            variants={cardContainer}
            className="mt-10 grid grid-cols-2 items-stretch gap-4 md:gap-6 lg:grid-cols-3 xl:grid-cols-4"
          >
            {PRODUCTS.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </motion.ul>
        </motion.div>
      </div>
    </section>
  );
}
