"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Trash2, X } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { CART_COPY } from "@/lib/content";
import { useCartCount, useCartHydrated, useCartStore, useCartTotals } from "@/lib/cart";
import { EASE_OUT_EXPO, CART_FEEDBACK, drawerBackdrop, drawerSlide, rowEnter } from "@/lib/motion";
import { getProduct, TEE_IMAGE } from "@/lib/products";
import { useModal } from "@/lib/use-modal";
import { CartEmptyState } from "./CartEmptyState";
import { FreeShippingBar } from "./FreeShippingBar";
import { Button } from "./ui/Button";
import { Price } from "./ui/Price";
import { QuantityStepper } from "./ui/QuantityStepper";

/* ============================================================
   MiniCart — the drawer that opens from the right.
   Rulebook: DESIGN_SYSTEM.md §E (drawerSlide / rowEnter) / §F.

   Opened by the navbar cart button or by a landing flight, and closed by the
   backdrop, Escape, the close button or a route change. Focus trapping, scroll
   locking and focus restore come from `useModal` — the same hook the navbar's
   mobile drawer uses.
   ============================================================ */

/** The image box: 72 wide, 90 tall, flat tee on `--surface`. */
const THUMB = { width: 72, height: 90 } as const;

export default function MiniCart() {
  const reduced = useReducedMotion();
  const open = useCartStore((state) => state.miniCartOpen);
  const closeMiniCart = useCartStore((state) => state.closeMiniCart);
  const setQty = useCartStore((state) => state.setQty);
  const remove = useCartStore((state) => state.remove);
  const pushToast = useCartStore((state) => state.pushToast);
  const lastAddedId = useCartStore((state) => state.lastAddedId);

  const lines = useCartStore((state) => state.lines);
  const totals = useCartTotals();
  const count = useCartCount();
  const hydrated = useCartHydrated();

  const panelRef = useRef<HTMLElement>(null);
  useModal(open, panelRef, closeMiniCart);

  /* A route change closes the drawer (e.g. "View cart" → /cart). */
  const pathname = usePathname();
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    closeMiniCart();
  }, [pathname, closeMiniCart]);

  const handleCheckout = () => {
    pushToast({ message: CART_COPY.checkoutDemo, duration: CART_FEEDBACK.toastMs });
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="mini-cart-backdrop"
            variants={drawerBackdrop}
            initial="hidden"
            animate="show"
            exit="exit"
            onClick={closeMiniCart}
            aria-hidden="true"
            className="fixed inset-0 z-[100] bg-ink/50"
          />

          <motion.aside
            key="mini-cart-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="mini-cart-title"
            variants={reduced ? drawerBackdrop : drawerSlide}
            initial="hidden"
            animate="show"
            exit="exit"
            className="fixed inset-y-0 right-0 z-[110] flex w-[min(26rem,100vw)] flex-col bg-paper text-ink"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 id="mini-cart-title" className="text-h3 font-medium">
                {CART_COPY.title} ({count})
              </h2>
              <button
                type="button"
                onClick={closeMiniCart}
                aria-label="Close cart"
                className="-mr-2 inline-flex size-11 items-center justify-center rounded-btn text-ink transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:transition-none"
              >
                <X className="size-5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            {!hydrated ? null : lines.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-6 py-10">
                <CartEmptyState compact onCta={closeMiniCart} />
              </div>
            ) : (
              <>
                <ul className="min-h-0 flex-1 overflow-y-auto px-6">
                  <AnimatePresence initial={false}>
                    {lines.map((line) => {
                      const product = getProduct(line.productId);
                      if (!product) return null;
                      const isNew = line.id === lastAddedId;

                      return (
                        <motion.li
                          key={line.id}
                          layout={!reduced}
                          variants={rowEnter}
                          initial="hidden"
                          animate="show"
                          exit="exit"
                          className="relative flex gap-4 border-b border-line py-4 last:border-b-0"
                        >
                          {isNew && (
                            <motion.span
                              aria-hidden="true"
                              initial={{ opacity: 1 }}
                              animate={{ opacity: 0 }}
                              transition={{
                                duration: CART_FEEDBACK.highlightMs / 1000,
                                ease: EASE_OUT_EXPO,
                              }}
                              className="pointer-events-none absolute -inset-x-2 inset-y-1 rounded-media ring-1 ring-accent"
                            />
                          )}

                          <div
                            className="shrink-0 overflow-hidden rounded-media bg-surface"
                            style={{ width: THUMB.width, height: THUMB.height }}
                          >
                            <Image
                              src={product.image}
                              alt={product.name}
                              width={TEE_IMAGE.width}
                              height={TEE_IMAGE.height}
                              sizes="72px"
                              className="h-full w-full object-contain"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="truncate text-body font-medium">{product.name}</p>
                                <p className="mt-1 flex items-center gap-2 text-small text-muted">
                                  <span
                                    aria-hidden="true"
                                    className="inline-block size-3 shrink-0 rounded-pill border border-line"
                                    style={{ backgroundColor: product.colorHex }}
                                  />
                                  <span className="truncate">
                                    {product.colorName} · Size {line.size}
                                  </span>
                                </p>
                              </div>

                              <button
                                type="button"
                                onClick={() => remove(line.id)}
                                aria-label={`Remove ${product.name}, size ${line.size}, from cart`}
                                className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-btn text-muted transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:transition-none"
                              >
                                <Trash2 className="size-4" strokeWidth={2} aria-hidden="true" />
                              </button>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-3">
                              <QuantityStepper
                                value={line.qty}
                                onChange={(next) => setQty(line.id, next)}
                                label={product.name}
                              />
                              <Price value={product.price * line.qty} />
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>

                <div className="border-t border-line px-6 py-5">
                  <FreeShippingBar subtotal={totals.subtotal} />

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="text-body">Subtotal</span>
                    <Price value={totals.subtotal} />
                  </div>

                  <div className="mt-5 grid gap-3">
                    <Button variant="secondary" href="/cart" fullWidth>
                      {CART_COPY.viewCart}
                    </Button>
                    <Button variant="primary" fullWidth onClick={handleCheckout}>
                      {CART_COPY.checkout}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
