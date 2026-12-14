"use client";

import {
  motion,
  useReducedMotion,
  useSpring,
  type MotionValue,
} from "framer-motion";
import { Check, Heart, Plus, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useCart } from "@/lib/cart";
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
import { formatPrice } from "@/lib/outfits";
import { TEE_IMAGE, type Product } from "@/lib/products";

/** How long the "Added" confirmation stays up, ms. */
const ADDED_MS = 1600;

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
 * A flat product shot on a tinted `--surface` panel, with the whole card acting
 * as a link (a stretched overlay) while the wishlist and quick-add buttons sit
 * above it. Motion is entirely token-driven: the scroll reveal and image wipe
 * come from the parent grid's variants, the pointer tilt / idle float / hover
 * scale come from `hoverTilt` and `cardFloat`, and everything reduces to a plain
 * fade under `prefers-reduced-motion`.
 */
export default function ProductCard({ product, index }: ProductCardProps) {
  const { addItem } = useCart();
  const hoverCapable = useHoverCapable();
  const reduced = useReducedMotion();

  const [wishlisted, setWishlisted] = useState(false);
  const [added, setAdded] = useState(false);
  const [hovered, setHovered] = useState(false);

  const imageRef = useRef<HTMLDivElement>(null);
  const rotateX = useSpring(0, hoverTilt.spring);
  const rotateY = useSpring(0, hoverTilt.spring);

  const motionOK = hoverCapable && !reduced;
  const teeActive = motionOK && hovered;
  const floatEnabled = motionOK && !hovered;

  /* "Added" is a one-shot confirmation, so it needs a timer — nothing per frame. */
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), ADDED_MS);
    return () => window.clearTimeout(timer);
  }, [added]);

  const resetTilt = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  const handleTilt = (event: ReactPointerEvent<HTMLLIElement>) => {
    const element = imageRef.current;
    if (!motionOK || !element) return;

    const rect = element.getBoundingClientRect();
    // -0.5 … 0.5 across the panel, scaled to ±`hoverTilt.max` degrees.
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    rotateY.set(px * hoverTilt.max * 2);
    rotateX.set(-py * hoverTilt.max * 2);
  };

  const handleAdd = () => {
    addItem();
    setAdded(true);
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

  const priceLabel = formatPrice(product.price);

  return (
    <motion.li
      variants={reduced ? softFade : cardReveal}
      whileTap={{ scale: 0.98 }}
      onPointerEnter={() => motionOK && setHovered(true)}
      onPointerLeave={() => {
        setHovered(false);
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
            ref={imageRef}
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
                  src={product.image}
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
            /* Desktop: a full-width bar that slides up out of the panel on hover. */
            <button
              type="button"
              onClick={handleAdd}
              className="absolute inset-x-0 bottom-0 z-20 flex h-11 translate-y-full items-center justify-center bg-ink text-paper transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover/card:translate-y-0 group-focus-within/card:translate-y-0 motion-reduce:transition-none"
            >
              <AddLabel added={added} />
            </button>
          ) : (
            /* Touch: a small, always-visible icon button — nothing hover-only. */
            <motion.button
              type="button"
              aria-label={`Add ${product.name} to cart`}
              onClick={handleAdd}
              whileTap={{ scale: TAP_SCALE }}
              className="absolute bottom-3 right-3 z-20 inline-flex size-11 items-center justify-center rounded-pill bg-ink text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              {added ? (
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
            <span className="flex items-baseline gap-2">
              <span className="text-body font-medium">{priceLabel}</span>
              {product.compareAt !== undefined && (
                <span className="text-small text-muted line-through">
                  {formatPrice(product.compareAt)}
                </span>
              )}
            </span>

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
        aria-label={`${product.name}, ${priceLabel}`}
        className="absolute inset-0 z-10 rounded-media focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      />
    </motion.li>
  );
}

/** The masked "Add to cart" → "Added" text swap inside the quick-add bar. */
function AddLabel({ added }: { added: boolean }) {
  return (
    <span className="relative block h-5 overflow-hidden text-nav font-medium uppercase tracking-nav">
      <motion.span
        className="block"
        animate={{ y: added ? "-50%" : "0%" }}
        transition={{ duration: DURATION.fast, ease: EASE_IN_OUT }}
      >
        <span className="flex h-5 items-center justify-center gap-2">
          <ShoppingBag className="size-4" strokeWidth={1.75} aria-hidden="true" />
          Add to cart
        </span>
        <span className="flex h-5 items-center justify-center gap-2">
          <Check className="size-4" strokeWidth={2} aria-hidden="true" />
          Added
        </span>
      </motion.span>
    </span>
  );
}
