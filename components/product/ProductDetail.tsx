"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import CartFlights from "@/components/CartFlights";
import MiniCart from "@/components/MiniCart";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import { ProductGallery, type GalleryViewId } from "@/components/product/ProductGallery";
import { ProductInfo } from "@/components/product/ProductInfo";
import { Toaster } from "@/components/Toaster";
import { AddToCartLabel } from "@/components/ui/AddToCartLabel";
import { Button } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { hydrateCart } from "@/lib/cart";
import { MIN_QTY } from "@/lib/constants";
import { PRODUCT_COPY } from "@/lib/content";
import {
  PRODUCT,
  STAGGER,
  maskReveal,
  maskUp,
  revealItem,
  softFade,
  staggerContainer,
  stickyBar,
} from "@/lib/motion";
import { TEE_IMAGE, type Product } from "@/lib/products";
import { useAddToCart } from "@/lib/use-add-to-cart";

/* ============================================================
   ProductDetail — the client shell for /products/[slug].
   Rulebook: DESIGN_SYSTEM.md §E (maskReveal, stickyBar) / §F (targets).

   The server page owns the data; this component owns the interaction it can
   only do in a browser: which gallery view is up, the chosen size and quantity,
   the add-to-cart flight's origin, and the sticky bar's visibility.

   A colourway change is a route change to a sibling slug, so `dir` is set from
   the direction the swatch row reported and both the gallery and the details
   column wipe the same way.
   ============================================================ */

/** The related rail reveals once, when it first crosses the fold. */
const VIEWPORT = { once: true, margin: "-80px" } as const;

type ProductDetailProps = {
  product: Product;
  /** The colourways of this cut, in catalogue order — the swatch row. */
  siblings: Product[];
  /** Other tees to send the reader to next. */
  related: Product[];
};

export default function ProductDetail({ product, siblings, related }: ProductDetailProps) {
  const reduced = useReducedMotion();
  const { status, busy, sizeError, shakeKey, add, clearSizeError } = useAddToCart();

  const [view, setView] = useState<GalleryViewId>("flat");
  const [dir, setDir] = useState(1);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(MIN_QTY);
  const [showSticky, setShowSticky] = useState(false);

  /* The element the tee flies from — the gallery hands us the wrapper around
     whatever image is currently on the stage. */
  const stageImage = useRef<HTMLDivElement | null>(null);
  const addButtonRef = useRef<HTMLDivElement>(null);

  // Read the saved cart back in on a direct visit to a product page.
  useEffect(() => {
    hydrateCart();
  }, []);

  /* The bar only appears once the in-page add button has scrolled up past the
     top edge — never while it is still below the fold. */
  useEffect(() => {
    const node = addButtonRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const handleStageImage = useCallback((element: HTMLDivElement) => {
    stageImage.current = element;
  }, []);

  const handleViewSelect = useCallback((next: GalleryViewId, direction: number) => {
    setView(next);
    setDir(direction);
  }, []);

  const handleSize = (next: string) => {
    setSize(next);
    clearSizeError();
  };

  /* Both the in-page button and the sticky bar run the same flow, flying from
     the image the reader is looking at. */
  const handleAdd = useCallback(() => {
    add({ productId: product.id, size, qty, source: stageImage.current });
  }, [add, product.id, size, qty]);

  const crumbs: { label: string; href?: string }[] = [
    { label: PRODUCT_COPY.home, href: "/" },
    { label: PRODUCT_COPY.category, href: PRODUCT_COPY.categoryHref },
    { label: product.name },
  ];

  return (
    <>
      <Navbar active />

      <main id="main" className="pt-18">
        <div className="mx-auto w-full max-w-content px-4 pb-28 md:px-8 lg:px-12 lg:pb-20">
          <motion.nav
            aria-label="Breadcrumb"
            variants={staggerContainer(PRODUCT.stagger)}
            initial="hidden"
            animate="show"
            className="pt-6 lg:pt-10"
          >
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted">
              {crumbs.map((crumb, index) => (
                <li key={crumb.label} className="flex items-center gap-x-2">
                  {index > 0 && (
                    <span aria-hidden="true" className="text-line">
                      /
                    </span>
                  )}
                  <span className="inline-block overflow-hidden">
                    <motion.span variants={revealItem(reduced, maskUp)} className="inline-block">
                      {crumb.href ? (
                        <Link
                          href={crumb.href}
                          className="rounded-btn transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:transition-none"
                        >
                          {crumb.label}
                        </Link>
                      ) : (
                        <span aria-current="page" className="text-ink">
                          {crumb.label}
                        </span>
                      )}
                    </motion.span>
                  </span>
                </li>
              ))}
            </ol>
          </motion.nav>

          <div className="mt-6 grid grid-cols-1 gap-10 lg:mt-10 lg:grid-cols-12 lg:gap-12">
            {/* Gallery — wiped in from the top on first paint. */}
            <motion.div
              variants={reduced ? softFade : maskReveal}
              initial="hidden"
              animate="show"
              className="lg:col-span-7"
            >
              <ProductGallery
                product={product}
                view={view}
                dir={dir}
                onViewSelect={handleViewSelect}
                onStageImage={handleStageImage}
              />
            </motion.div>

            {/* Details — sticks below the 72px navbar on desktop. */}
            <div
              className="lg:col-span-5 lg:sticky lg:self-start"
              style={{ top: PRODUCT.stickyTop }}
            >
              <ProductInfo
                product={product}
                siblings={siblings}
                dir={dir}
                size={size}
                onSizeChange={handleSize}
                qty={qty}
                onQtyChange={setQty}
                status={status}
                busy={busy}
                sizeError={sizeError}
                shakeKey={shakeKey}
                onAdd={handleAdd}
                onColourDirection={setDir}
                addButtonRef={addButtonRef}
              />
            </div>
          </div>

          {related.length > 0 && (
            <motion.section
              initial="hidden"
              whileInView="show"
              viewport={VIEWPORT}
              variants={staggerContainer(STAGGER.base)}
              className="mt-20 lg:mt-28"
            >
              <h2 className="text-h2">{PRODUCT_COPY.related}</h2>

              <ul className="mt-6 flex snap-x snap-proximity gap-4 overflow-x-auto pb-2 [&>li]:w-[70%] [&>li]:shrink-0 [&>li]:snap-start sm:[&>li]:w-[45%] lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0 lg:[&>li]:w-auto">
                {related.map((item, index) => (
                  <ProductCard key={item.id} product={item} index={index} />
                ))}
              </ul>

              <div className="mt-8">
                <Button variant="secondary" href={PRODUCT_COPY.categoryHref}>
                  {PRODUCT_COPY.relatedCta}
                </Button>
              </div>
            </motion.section>
          )}
        </div>
      </main>

      {/* Mobile bottom bar — the same add flow, always within reach. Stays
          below the mini cart (z-40 vs z-[100]/[110]). */}
      <AnimatePresence>
        {showSticky && (
          <motion.div
            key="sticky-add"
            variants={stickyBar}
            initial="hidden"
            animate="show"
            exit="exit"
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper px-4 pb-safe pt-3 lg:hidden"
          >
            <div className="flex items-center gap-3">
              <span className="size-12 shrink-0 overflow-hidden rounded-media bg-surface">
                <Image
                  src={product.images.flat}
                  alt=""
                  width={TEE_IMAGE.width}
                  height={TEE_IMAGE.height}
                  sizes="48px"
                  className="h-full w-full object-contain"
                />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-nav font-medium uppercase tracking-nav text-muted">
                  {product.name}
                </p>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <Price value={product.price} compareAt={product.compareAt} />
                  {size && (
                    <span className="text-small text-muted">{`${PRODUCT_COPY.sizeLabel} ${size}`}</span>
                  )}
                </div>
              </div>

              <Button
                variant="primary"
                onClick={handleAdd}
                aria-disabled={busy}
                aria-live="polite"
                className="min-h-12 shrink-0"
              >
                <AddToCartLabel status={status} />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <MiniCart />
      <CartFlights />
      <Toaster />
    </>
  );
}
