"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import CartFlights from "@/components/CartFlights";
import { CartEmptyState } from "@/components/CartEmptyState";
import { FreeShippingBar } from "@/components/FreeShippingBar";
import MiniCart from "@/components/MiniCart";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import { Toaster } from "@/components/Toaster";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CountUp } from "@/components/ui/CountUp";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { hydrateCart, useCartCount, useCartHydrated, useCartStore, useCartTotals } from "@/lib/cart";
import type { CartLine } from "@/lib/cart-math";
import { CART_COPY } from "@/lib/content";
import {
  CART_FEEDBACK,
  STAGGER,
  maskUp,
  revealItem,
  rowEnter,
  staggerContainer,
  summaryEnter,
} from "@/lib/motion";
import { getProduct, PRODUCTS, TEE_IMAGE } from "@/lib/products";

/* ============================================================
   CartPage — the /cart route.
   Rulebook: DESIGN_SYSTEM.md §E (rowEnter / summaryEnter / countSpring) / §F.

   The header reveals masked, the rows stagger in, and the summary follows from
   the right once they have landed. Every number counts to its new value through
   `CountUp`, and a removal is always undoable from the toast in the corner.
   The entrance is the only scroll-independent motion here — the page owns the
   fold, so it animates on mount rather than on view.
   ============================================================ */

const VIEWPORT = { once: true, margin: "-80px" } as const;

/** The row thumbnail renders at 112px from `sm`, 80px below it. */
const ROW_THUMB_SIZES = "(min-width: 640px) 112px, 80px";

/** A row's quantity control drives the store; the row itself only renders. */
function CartRow({ line, onRemove }: { line: CartLine; onRemove: (id: string) => void }) {
  const reduced = useReducedMotion();
  const setQty = useCartStore((state) => state.setQty);
  const product = getProduct(line.productId);

  if (!product) return null;

  return (
    <motion.li
      layout={!reduced}
      variants={revealItem(reduced, rowEnter)}
      exit="exit"
      className="flex gap-4 py-6 sm:gap-6"
    >
      {/* Decorative: the name link below is the accessible one. */}
      <Link
        href={product.href}
        tabIndex={-1}
        aria-hidden="true"
        className="group/tee relative shrink-0 overflow-hidden rounded-media bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      >
        <div className="aspect-[4/5] w-20 sm:w-28">
          <Image
            src={product.image}
            alt=""
            width={TEE_IMAGE.width}
            height={TEE_IMAGE.height}
            sizes={ROW_THUMB_SIZES}
            className="h-full w-full object-contain transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover/tee:scale-[1.03] motion-reduce:transition-none"
          />
        </div>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link
              href={product.href}
              className="group/name rounded-btn text-body font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              <span className="relative inline-block">
                {product.name}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover/name:scale-x-100 motion-reduce:transition-none"
                />
              </span>
            </Link>

            <p className="mt-2 flex items-center gap-2 text-small text-muted">
              <span
                aria-hidden="true"
                className="inline-block size-3.5 shrink-0 rounded-pill border border-line"
                style={{ backgroundColor: product.colorHex }}
              />
              <span className="truncate">
                {product.colorName} · Size {line.size}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onRemove(line.id)}
            aria-label={`Remove ${product.name}, size ${line.size}, from cart`}
            className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-btn text-muted transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:transition-none"
          >
            <Trash2 className="size-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-5">
          <QuantityStepper
            value={line.qty}
            onChange={(next) => setQty(line.id, next)}
            label={product.name}
          />
          <CountUp value={product.price * line.qty} className="text-body font-medium" />
        </div>
      </div>
    </motion.li>
  );
}

export default function CartPage() {
  const reduced = useReducedMotion();

  const lines = useCartStore((state) => state.lines);
  const remove = useCartStore((state) => state.remove);
  const undoRemove = useCartStore((state) => state.undoRemove);
  const applyCode = useCartStore((state) => state.applyCode);
  const removeCode = useCartStore((state) => state.removeCode);
  const appliedCode = useCartStore((state) => state.code);
  const pushToast = useCartStore((state) => state.pushToast);

  const totals = useCartTotals();
  const count = useCartCount();
  const hydrated = useCartHydrated();

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState(false);

  // Read the saved cart back in on a direct visit to /cart.
  useEffect(() => {
    hydrateCart();
  }, []);

  /* Anything in the cart already is out of the running for "Complete the look". */
  const inCart = useMemo(() => new Set(lines.map((line) => line.productId)), [lines]);
  const suggestions = useMemo(
    () => PRODUCTS.filter((product) => !inCart.has(product.id)).slice(0, 4),
    [inCart],
  );

  const handleRemove = (id: string) => {
    remove(id);
    pushToast({
      message: CART_COPY.itemRemoved,
      actionLabel: CART_COPY.undo,
      action: undoRemove,
      duration: CART_FEEDBACK.toastMs,
    });
  };

  const handleCodeChange = (event: ChangeEvent<HTMLInputElement>) => {
    setCode(event.target.value);
    if (codeError) setCodeError(false);
  };

  const handleApply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (code.trim().length === 0) return;
    if (applyCode(code)) {
      setCode("");
      setCodeError(false);
    } else {
      setCodeError(true);
    }
  };

  const handleCheckout = () => {
    pushToast({ message: CART_COPY.checkoutDemo, duration: CART_FEEDBACK.toastMs });
  };

  const hasItems = hydrated && lines.length > 0;

  return (
    <>
      <Navbar active />

      <main id="main" className="pt-18">
        <div
          className={`mx-auto w-full max-w-content px-4 md:px-8 lg:px-12 ${
            hasItems ? "pb-32 lg:pb-20" : "pb-20"
          }`}
        >
          {/* Header — heading masked, the rest crossing on the same beat. */}
          <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-10 lg:pt-16">
            <div className="flex flex-wrap items-center gap-3">
              <div className="overflow-hidden">
                <motion.h1
                  initial="hidden"
                  animate="show"
                  variants={revealItem(reduced, maskUp)}
                  className="text-h1"
                >
                  {CART_COPY.title}
                </motion.h1>
              </div>

              {hydrated && count > 0 && (
                <Badge>{`${count} ${count === 1 ? "item" : "items"}`}</Badge>
              )}
            </div>

            <Link
              href="/"
              className="group inline-flex min-h-11 items-center gap-2 rounded-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              <span className="relative inline-block text-nav font-medium uppercase tracking-nav">
                {CART_COPY.continueShopping}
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
          </header>

          {/* The saved cart is read on the client — nothing cart-shaped paints
              before it lands, and the space is reserved so nothing shifts. */}
          {!hydrated ? (
            <div className="min-h-[60svh]" aria-hidden="true" />
          ) : lines.length === 0 ? (
            <CartEmptyState href="/#main" className="py-16 lg:py-24" />
          ) : (
            <>
              <motion.div
                initial="hidden"
                animate="show"
                variants={staggerContainer(STAGGER.tight)}
                className="mt-10 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-12 lg:gap-12"
              >
                <motion.ul
                  layout={!reduced}
                  variants={staggerContainer(STAGGER.tight)}
                  className="divide-y divide-line border-y border-line lg:col-span-8"
                >
                  <AnimatePresence>
                    {lines.map((line) => (
                      <CartRow key={line.id} line={line} onRemove={handleRemove} />
                    ))}
                  </AnimatePresence>
                </motion.ul>

                <motion.aside
                  variants={revealItem(reduced, summaryEnter)}
                  className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start"
                >
                  <div className="rounded-media border border-line p-6">
                    <h2 className="text-h3 font-medium">{CART_COPY.summaryTitle}</h2>

                    <dl className="mt-6 space-y-3 text-body">
                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-muted">Subtotal</dt>
                        <dd>
                          <CountUp value={totals.subtotal} />
                        </dd>
                      </div>

                      <AnimatePresence initial={false}>
                        {totals.discount > 0 && (
                          <motion.div
                            key="discount"
                            initial="hidden"
                            animate="show"
                            exit="exit"
                            variants={rowEnter}
                            className="flex items-center justify-between gap-4"
                          >
                            <dt className="text-muted">Discount</dt>
                            <dd className="inline-flex items-baseline gap-1">
                              <span aria-hidden="true">−</span>
                              <CountUp value={totals.discount} />
                            </dd>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="flex items-center justify-between gap-4">
                        <dt className="text-muted">Shipping</dt>
                        <dd>
                          {totals.shipping === 0 ? "Free" : <CountUp value={totals.shipping} />}
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-4">
                        <dt className="text-h3 font-medium">Total</dt>
                        <dd>
                          <CountUp value={totals.total} className="text-h2 font-medium" />
                        </dd>
                      </div>
                    </dl>

                    <FreeShippingBar subtotal={totals.subtotal} className="mt-6" />

                    <div className="mt-6">
                      <p className="text-nav font-medium uppercase tracking-nav text-muted">
                        {CART_COPY.discountLabel}
                      </p>

                      {appliedCode ? (
                        <motion.div initial="hidden" animate="show" variants={rowEnter}>
                          <span className="mt-2 inline-flex h-11 items-center gap-2 rounded-pill border border-line pl-4 pr-0">
                            <span className="text-small font-medium">{appliedCode}</span>
                            <button
                              type="button"
                              onClick={removeCode}
                              aria-label={CART_COPY.discountRemove(appliedCode)}
                              className="inline-flex size-11 items-center justify-center rounded-pill text-muted transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:transition-none"
                            >
                              <X className="size-4" strokeWidth={2} aria-hidden="true" />
                            </button>
                          </span>
                        </motion.div>
                      ) : (
                        <form onSubmit={handleApply} className="mt-2">
                          <div className="flex gap-2">
                            <input
                              id="discount-code"
                              name="discount-code"
                              type="text"
                              value={code}
                              onChange={handleCodeChange}
                              placeholder={CART_COPY.discountPlaceholder}
                              aria-label={CART_COPY.discountLabel}
                              aria-invalid={codeError || undefined}
                              aria-describedby={codeError ? "discount-code-error" : undefined}
                              autoComplete="off"
                              spellCheck={false}
                              className={`h-11 min-w-0 flex-1 rounded-btn border bg-paper px-3 text-body text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper ${
                                codeError ? "border-accent" : "border-line"
                              }`}
                            />
                            <Button
                              type="submit"
                              variant="secondary"
                              disabled={code.trim().length === 0}
                            >
                              {CART_COPY.discountApply}
                            </Button>
                          </div>
                          <p
                            id="discount-code-error"
                            aria-live="polite"
                            className="mt-2 min-h-5 text-small text-accent"
                          >
                            {codeError ? CART_COPY.discountInvalid : ""}
                          </p>
                        </form>
                      )}
                    </div>

                    <Button
                      variant="primary"
                      fullWidth
                      className="mt-6"
                      onClick={handleCheckout}
                    >
                      {CART_COPY.checkout}
                    </Button>

                    <p className="mt-4 text-small text-muted">{CART_COPY.trustLine}</p>
                  </div>
                </motion.aside>
              </motion.div>

              {suggestions.length > 0 && (
                <motion.section
                  initial="hidden"
                  whileInView="show"
                  viewport={VIEWPORT}
                  variants={staggerContainer(STAGGER.base)}
                  className="mt-16 lg:mt-24"
                >
                  <h2 className="text-h2">{CART_COPY.completeTheLook}</h2>

                  <ul className="mt-6 flex snap-x snap-proximity gap-4 overflow-x-auto pb-2 [&>li]:w-[70%] [&>li]:shrink-0 [&>li]:snap-start sm:[&>li]:w-[45%] lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-0 lg:[&>li]:w-auto">
                    {suggestions.map((product, index) => (
                      <ProductCard key={product.id} product={product} index={index} />
                    ))}
                  </ul>
                </motion.section>
              )}
            </>
          )}
        </div>
      </main>

      {/* Mobile bottom bar — the summary's Checkout, always within reach. */}
      {hasItems && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper px-4 pb-4 pt-3 lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-nav font-medium uppercase tracking-nav text-muted">Total</p>
              <CountUp value={totals.total} className="text-h3 font-medium" />
            </div>
            <Button variant="primary" onClick={handleCheckout}>
              {CART_COPY.checkout}
            </Button>
          </div>
        </div>
      )}

      <MiniCart />
      <CartFlights />
      <Toaster />
    </>
  );
}
