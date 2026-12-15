"use client";

import { motion, useReducedMotion, useSpring, type MotionValue } from "framer-motion";
import { Check, Heart, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AddToCartLabel } from "@/components/ui/AddToCartLabel";
import { Price } from "@/components/ui/Price";
import {
  DURATION,
  EASE_IN_OUT,
  EASE_OUT_EXPO,
  TAP_SCALE,
  cardFloat,
  cardReveal,
  hoverTilt,
  maskReveal,
  softFade,
  useHoverCapable,
} from "@/lib/motion";
import { TEE_IMAGE, type Product } from "@/lib/products";
import { useAddToCart } from "@/lib/use-add-to-cart";

/** Grid column width hints, matching the section's `grid-cols-*`. */
const CARD_SIZES = "(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw";

type ProductCardProps = {
  product: Product;
  /** Position in the grid — offsets the idle float so cards never sync. */
  index: number;
};

/**
 * One product card.
 *
 * The quick add now expands into size chips inside its own footprint (a
 * `layoutId` morph, no height animation) — hovering the desktop bar or tapping
 * the touch icon reveals S / M / L / XL, and choosing one runs the shared
 * add-to-cart flow and flies the tee to the navbar. The scroll reveal, image
 * wipe, pointer tilt and idle float are unchanged; everything reduces to a
 * plain fade under `prefers-reduced-motion`.
 */
export default function ProductCard({ product, index }: ProductCardProps) {
  const { status, add } = useAddToCart();
  const reduced = useReducedMotion();

  const [wishlisted, setWishlisted] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const teeRef = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(0, hoverTilt.spring);
  const rotateY = useSpring(0, hoverTilt.spring);

  // `useHoverCapable` renders the touch layout on the server; the desktop bar
  // swaps in after hydration (no mismatch). Hover-only affordances read this.
  const hoverCapable = useHoverCapable();
  const motionOK = hoverCapable && !reduced;
  const teeActive = motionOK && hovered;
  const floatEnabled = motionOK && !hovered;

  const resetTilt = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  const handleTilt = (event: ReactPointerEvent<HTMLLIElement>) => {
    const element = teeRef.current;
    if (!motionOK || !element) return;

    const rect = element.getBoundingClientRect();
    // -0.5 … 0.5 across the panel, scaled to ±`hoverTilt.max` degrees.
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(px * hoverTilt.max * 2);
    rotateX.set(-py * hoverTilt.max * 2);
  };

  const handlePick = (size: string) => {
    setExpanded(false);
    add({ productId: product.id, size, source: teeRef.current });
  };

  const floatTransition = floatEnabled
    ? {
        duration: cardFloat.duration,
        ease: EASE_IN_OUT,
        repeat: Infinity,
        repeatType: "loop" as const,
        delay: index * cardFloat.step,
      }
    : { duration: DURATION.base, ease: EASE_IN_OUT };

  const sizeRow = (
    <motion.div
      layoutId={`quick-add-${product.id}`}
      className="flex h-11 w-full bg-ink text-paper"
    >
      {product.sizes.map((size) => (
        <button
          key={size}
          type="button"
          onClick={() => handlePick(size)}
          aria-label={`Add ${product.name}, size ${size}, to cart`}
          className="flex-1 text-nav font-medium uppercase tracking-nav transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-paper hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paper motion-reduce:transition-none"
        >
          {size}
        </button>
      ))}
    </motion.div>
  );

  return (
    <motion.li
      variants={reduced ? softFade : cardReveal}
      whileTap={{ scale: 0.98 }}
      onPointerEnter={() => motionOK && setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
        // Hover-driven chips close with the pointer; touch and keyboard keep
        // them open until a size is picked.
        if (hoverCapable) setExpanded(false);
        resetTilt();
      }}
      onPointerMove={handleTilt}
      className="group/card relative h-full"
    >
      <div className="flex h-full flex-col">
        {/* Image panel */}
        <div
          className="relative overflow-hidden rounded-media bg-surface"
          style={{ aspectRatio: "4 / 5" }}
        >
          <motion.div
            variants={reduced ? softFade : maskReveal}
            className="absolute inset-0"
          >
            {/* Floor shadow — opacity + scaleX only. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[9%] flex justify-center">
              <motion.span
                aria-hidden="true"
                className="h-5 w-[46%] rounded-[50%] bg-ink blur-xl"
                initial={{ opacity: 0.12, scaleX: 1 }}
                animate={{ opacity: teeActive ? 0.18 : 0.12, scaleX: teeActive ? 0.86 : 1 }}
                transition={{ duration: DURATION.base, ease: EASE_OUT_EXPO }}
              />
            </div>

            {/* Tilt (rotateX/rotateY, own perspective) → float + hover scale. */}
            <motion.div
              style={{
                rotateX: rotateX as MotionValue<number>,
                rotateY: rotateY as MotionValue<number>,
                transformPerspective: hoverTilt.perspective,
                transformStyle: "preserve-3d",
              }}
              className="absolute inset-0 p-[11%]"
            >
              <motion.div
                ref={teeRef}
                className="relative h-full w-full"
                animate={{
                  scale: teeActive ? 1.06 : 1,
                  rotate: teeActive ? -2 : 0,
                  y: floatEnabled ? [0, -cardFloat.distance, 0] : 0,
                }}
                transition={{
                  scale: { duration: DURATION.slow, ease: EASE_OUT_EXPO },
                  rotate: { duration: DURATION.slow, ease: EASE_OUT_EXPO },
                  y: floatTransition,
                }}
              >
                <Image
                  src={product.images.flat}
                  alt={`${product.colorName} ${product.name}`}
                  width={TEE_IMAGE.width}
                  height={TEE_IMAGE.height}
                  sizes={CARD_SIZES}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </motion.div>
            </motion.div>
          </motion.div>

          {product.badge && (
            <span
              className={`absolute left-3 top-3 z-20 inline-flex items-center rounded-pill px-3 py-1.5 text-badge uppercase ${
                product.badge === "Sale" ? "bg-accent text-paper" : "bg-paper text-ink"
              }`}
            >
              {product.badge}
            </span>
          )}

          <motion.button
            type="button"
            aria-label={
              wishlisted
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            aria-pressed={wishlisted}
            onClick={() => setWishlisted((current) => !current)}
            whileTap={{ scale: 0.9 }}
            className="absolute right-3 top-3 z-20 inline-flex size-11 items-center justify-center rounded-pill border border-line bg-paper text-ink transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            <Heart
              className="size-5"
              strokeWidth={1.75}
              fill={wishlisted ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </motion.button>

          {hoverCapable ? (
            /* Desktop: a full-width bar that slides up on hover, then morphs
               into the size chips as the pointer reaches it. */
            <div
              onPointerEnter={() => setExpanded(true)}
              className="absolute inset-x-0 bottom-0 z-20 h-11 translate-y-full overflow-hidden transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover/card:translate-y-0 group-focus-within/card:translate-y-0 motion-reduce:transition-none"
            >
              {expanded ? (
                sizeRow
              ) : (
                <motion.button
                  layoutId={`quick-add-${product.id}`}
                  type="button"
                  onClick={() => setExpanded(true)}
                  aria-label={`Add ${product.name} to cart`}
                  aria-disabled={status === "adding"}
                  className="flex h-11 w-full items-center justify-center bg-ink text-paper"
                >
                  <AddToCartLabel status={status} />
                </motion.button>
              )}
            </div>
          ) : expanded ? (
            /* Touch: the tapped icon expands into the same chips row. */
            <div className="absolute inset-x-0 bottom-0 z-20">{sizeRow}</div>
          ) : (
            /* Touch: a small, always-visible icon button — nothing hover-only. */
            <motion.button
              layoutId={`quick-add-${product.id}`}
              type="button"
              aria-label={`Add ${product.name} to cart`}
              aria-disabled={status === "adding"}
              onClick={() => setExpanded(true)}
              whileTap={{ scale: TAP_SCALE }}
              className="absolute bottom-3 right-3 z-20 inline-flex size-11 items-center justify-center rounded-pill bg-ink text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              {status === "added" ? (
                <Check className="size-5" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Plus className="size-5" strokeWidth={2} aria-hidden="true" />
              )}
            </motion.button>
          )}
        </div>

        {/* Meta */}
        <div className="mt-4 flex flex-1 flex-col">
          <p className="text-nav font-medium uppercase tracking-nav text-muted">{product.category}</p>
          <h3 className="mt-1 text-body font-medium">{product.name}</h3>

          <div className="mt-2 flex items-center justify-between gap-3">
            <Price value={product.price} compareAt={product.compareAt} />

            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-4 shrink-0 rounded-[3px] border border-line"
                style={{ backgroundColor: product.colorHex }}
              />
              <span className="text-small text-muted">{product.colorName}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Stretched link: the whole card navigates, the buttons above do not. */}
      <Link
        href={product.href}
        aria-label={`${product.name}, ${product.colorName}`}
        className="absolute inset-0 z-10 rounded-media focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      />
    </motion.li>
  );
}
