"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type Ref } from "react";
import { AddToCartLabel } from "@/components/ui/AddToCartLabel";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { SizeSelector } from "@/components/ui/SizeSelector";
import { Swatch } from "@/components/ui/Swatch";
import { FREE_SHIPPING_THRESHOLD, MAX_QTY, MIN_QTY, SHIPPING_FEE } from "@/lib/constants";
import { PRODUCT_COPY } from "@/lib/content";
import {
  EASE_OUT_EXPO,
  PRODUCT,
  cardContainer,
  drawerBackdrop,
  drawerSlide,
  galleryFade,
  gallerySlide,
  revealItem,
  rowEnter,
  tabPanel,
  tabPanelReduced,
} from "@/lib/motion";
import { formatPrice } from "@/lib/outfits";
import type { Product } from "@/lib/products";
import type { AddStatus } from "@/lib/use-add-to-cart";
import { useModal } from "@/lib/use-modal";

/* ============================================================
   ProductInfo — the details column: colour, size, quantity, add to cart and
   the information tabs.
   Rulebook: DESIGN_SYSTEM.md §E (gallerySlide, tabPanel), §F (targets).

   Panels share one grid cell, so switching a tab never changes the column's
   height — only the active panel is visible.
   ============================================================ */

type TabId = (typeof PRODUCT_COPY.tabs)[number]["id"];

type ProductInfoProps = {
  product: Product;
  /** The colourways of this cut — the swatch row. */
  siblings: Product[];
  /** Wipe direction, shared with the gallery so a colourway change reads as one movement. */
  dir: number;
  size: string | null;
  onSizeChange: (size: string) => void;
  qty: number;
  onQtyChange: (qty: number) => void;
  status: AddStatus;
  busy: boolean;
  sizeError: boolean;
  shakeKey: number;
  onAdd: () => void;
  /** Reports the wipe direction of a colourway change. */
  onColourDirection: (dir: number) => void;
  /** The in-page add button, observed to decide when the sticky bar shows. */
  addButtonRef: Ref<HTMLDivElement>;
};

export function ProductInfo({
  product,
  siblings,
  dir,
  size,
  onSizeChange,
  qty,
  onQtyChange,
  status,
  busy,
  sizeError,
  shakeKey,
  onAdd,
  onColourDirection,
  addButtonRef,
}: ProductInfoProps) {
  const reduced = useReducedMotion();
  const router = useRouter();

  const [wishlisted, setWishlisted] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>(PRODUCT_COPY.tabs[0].id);

  const guideRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  useModal(guideOpen, guideRef, () => setGuideOpen(false));

  const pickColour = (next: Product) => {
    if (next.id === product.id) return;
    const from = siblings.findIndex((entry) => entry.id === product.id);
    const to = siblings.findIndex((entry) => entry.id === next.id);
    onColourDirection(to >= from ? 1 : -1);
    router.push(next.href, { scroll: false });
  };

  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, position: number) => {
    const last = PRODUCT_COPY.tabs.length - 1;
    let next = -1;
    if (event.key === "ArrowRight") next = position === last ? 0 : position + 1;
    else if (event.key === "ArrowLeft") next = position === 0 ? last : position - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next < 0) return;

    event.preventDefault();
    setActiveTab(PRODUCT_COPY.tabs[next].id);
    tabsRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  const eyebrow = "text-nav font-medium uppercase tracking-nav text-muted";
  const linkRow =
    "inline-flex min-h-11 items-center text-small font-medium underline decoration-line underline-offset-4 transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:decoration-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

  return (
    <motion.div variants={cardContainer} initial="hidden" animate="show">
      <motion.div variants={revealItem(reduced, rowEnter)} className="flex items-center gap-3">
        {product.badge && (
          <Badge tone={product.badge === "Sale" ? "accent" : "neutral"}>{product.badge}</Badge>
        )}
        <span className={eyebrow}>{product.category}</span>
      </motion.div>

      {/* The name and price ride the same wipe as the gallery, so a colourway
          change reads as one movement. */}
      <div className="mt-3 grid">
        <AnimatePresence custom={dir} initial={false}>
          <motion.div
            key={product.id}
            variants={reduced ? galleryFade : gallerySlide}
            initial="enter"
            animate="center"
            exit="exit"
            className="col-start-1 row-start-1"
          >
            <h1 className="text-h1 font-semibold tracking-heading">{product.name}</h1>
            <Price value={product.price} compareAt={product.compareAt} size="lg" className="mt-2" />
          </motion.div>
        </AnimatePresence>
      </div>

      <motion.div variants={revealItem(reduced, rowEnter)} className="mt-8">
        <span className={eyebrow}>{PRODUCT_COPY.colourLabel}</span>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {siblings.map((sibling) => (
            <Swatch
              key={sibling.id}
              colorHex={sibling.colorHex}
              colorName={sibling.colorName}
              selected={sibling.id === product.id}
              onClick={() => pickColour(sibling)}
            />
          ))}
          <span className="ml-1 text-small text-muted">{product.colorName}</span>
        </div>
      </motion.div>

      <motion.div variants={revealItem(reduced, rowEnter)} className="mt-8">
        <SizeSelector
          sizes={product.sizes}
          value={size}
          onChange={onSizeChange}
          label={PRODUCT_COPY.sizeLabel}
          name={PRODUCT_COPY.sizeLabel}
          error={sizeError}
          shakeKey={shakeKey}
        />
        <button type="button" onClick={() => setGuideOpen(true)} className={`${linkRow} -mt-1`}>
          {PRODUCT_COPY.sizeGuide}
        </button>
      </motion.div>

      <motion.div variants={revealItem(reduced, rowEnter)} className="mt-6">
        <QuantityStepper
          value={qty}
          onChange={onQtyChange}
          min={MIN_QTY}
          max={MAX_QTY}
          label={PRODUCT_COPY.quantityLabel}
        />
      </motion.div>

      <motion.div ref={addButtonRef} variants={revealItem(reduced, rowEnter)} className="mt-8">
        <Button
          variant="primary"
          fullWidth
          onClick={onAdd}
          aria-disabled={busy}
          aria-live="polite"
        >
          <AddToCartLabel status={status} />
        </Button>
        <Button
          variant="secondary"
          fullWidth
          className="mt-3"
          onClick={() => setWishlisted((on) => !on)}
          aria-pressed={wishlisted}
        >
          <Heart
            aria-hidden="true"
            className="size-5"
            strokeWidth={1.75}
            fill={wishlisted ? "currentColor" : "none"}
          />
          {wishlisted ? PRODUCT_COPY.wishlistRemove : PRODUCT_COPY.wishlistAdd}
        </Button>
      </motion.div>

      <motion.div variants={revealItem(reduced, rowEnter)} className="mt-12">
        <div
          ref={tabsRef}
          role="tablist"
          aria-label={PRODUCT_COPY.infoTabsLabel}
          className="flex gap-6 border-b border-line"
        >
          {PRODUCT_COPY.tabs.map((tab, position) => {
            const selected = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => handleTabKey(event, position)}
                className={`relative inline-flex min-h-11 items-center pb-3 pt-3 text-nav font-medium uppercase tracking-nav transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper ${
                  selected ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {tab.label}
                {selected && (
                  <motion.span
                    layoutId="product-tab-indicator"
                    aria-hidden="true"
                    transition={{ duration: PRODUCT.indicatorDuration, ease: EASE_OUT_EXPO }}
                    className="absolute inset-x-0 -bottom-px h-px bg-ink"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid">
          {PRODUCT_COPY.tabs.map((tab) => {
            const selected = tab.id === activeTab;
            return (
              <motion.div
                key={tab.id}
                id={`panel-${tab.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${tab.id}`}
                aria-hidden={!selected}
                variants={reduced ? tabPanelReduced : tabPanel}
                initial={false}
                animate={selected ? "show" : "hidden"}
                className={`col-start-1 row-start-1 ${selected ? "" : "pointer-events-none"}`}
              >
                {tab.id === "details" ? (
                  <>
                    <p className="text-body text-muted">{product.description}</p>
                    <ul className="mt-5 border-y border-line">
                      {product.highlights.map((highlight) => (
                        <li key={highlight} className="border-b border-line py-3 text-body last:border-b-0">
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}

                {tab.id === "fit" ? (
                  <dl className="border-y border-line">
                    <div className="grid gap-1 border-b border-line py-3 sm:grid-cols-[8rem_1fr]">
                      <dt className={eyebrow}>{PRODUCT_COPY.fitLabel}</dt>
                      <dd className="text-body">{product.fit}</dd>
                    </div>
                    <div className="grid gap-1 border-b border-line py-3 sm:grid-cols-[8rem_1fr]">
                      <dt className={eyebrow}>{PRODUCT_COPY.fabricLabel}</dt>
                      <dd className="text-body">{product.fabric}</dd>
                    </div>
                    <div className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr]">
                      <dt className={eyebrow}>{PRODUCT_COPY.careLabel}</dt>
                      <dd>
                        <ul className="space-y-1 text-body">
                          {product.care.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  </dl>
                ) : null}

                {tab.id === "shipping" ? (
                  <div className="space-y-3 text-body text-muted">
                    <p>{PRODUCT_COPY.shippingDispatch}</p>
                    <p>{PRODUCT_COPY.shippingReturns}</p>
                    <p>
                      {PRODUCT_COPY.shippingFree(formatPrice(FREE_SHIPPING_THRESHOLD))}{" "}
                      {PRODUCT_COPY.shippingFee(formatPrice(SHIPPING_FEE))}
                    </p>
                  </div>
                ) : null}
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      <AnimatePresence>
        {guideOpen && (
          <>
            <motion.div
              key="size-guide-backdrop"
              variants={drawerBackdrop}
              initial="hidden"
              animate="show"
              exit="exit"
              onClick={() => setGuideOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-[100] bg-ink/50"
            />

            <motion.aside
              key="size-guide-panel"
              ref={guideRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="size-guide-title"
              variants={reduced ? drawerBackdrop : drawerSlide}
              initial="hidden"
              animate="show"
              exit="exit"
              className="fixed inset-y-0 right-0 z-[110] flex w-[min(26rem,100vw)] flex-col bg-paper text-ink"
            >
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <h2 id="size-guide-title" className="text-h3 font-medium">
                  {PRODUCT_COPY.sizeGuideHeading}
                </h2>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label={PRODUCT_COPY.close}
                  className="-mr-2 inline-flex size-11 items-center justify-center rounded-btn text-ink transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:transition-none"
                >
                  <X className="size-5" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                <p className="text-body text-muted">{PRODUCT_COPY.sizeGuideIntro}</p>

                <table className="mt-5 w-full border-collapse text-small">
                  <caption className="sr-only">{PRODUCT_COPY.sizeGuideHeading}</caption>
                  <thead>
                    <tr className="border-b border-line">
                      {PRODUCT_COPY.sizeColumns.map((column) => (
                        <th
                          key={column}
                          scope="col"
                          className="py-2 text-left text-nav font-medium uppercase tracking-nav text-muted"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {PRODUCT_COPY.sizeRows.map((row) => (
                      <tr key={row[0]} className="border-b border-line">
                        {row.map((cell, cellIndex) =>
                          cellIndex === 0 ? (
                            <th key={cell} scope="row" className="py-3 text-left text-body font-medium">
                              {cell}
                            </th>
                          ) : (
                            <td key={`${cell}-${cellIndex}`} className="py-3 text-body tabular-nums">
                              {cell}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>

                <p className="mt-5 text-small text-muted">{PRODUCT_COPY.sizeGuideNote}</p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default ProductInfo;
