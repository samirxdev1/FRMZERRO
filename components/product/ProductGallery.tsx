"use client";

import { AnimatePresence, motion, useReducedMotion, useSpring, type PanInfo } from "framer-motion";
import Image from "next/image";
import { useCallback, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { PRODUCT_COPY } from "@/lib/content";
import {
  DURATION,
  EASE_IN_OUT,
  EASE_OUT_EXPO,
  GALLERY,
  PRODUCT,
  cardFloat,
  galleryFade,
  gallerySlide,
  useHoverCapable,
  useIsDesktop,
} from "@/lib/motion";
import { MODEL_CANVAS } from "@/lib/outfits";
import { TEE_IMAGE, type Product } from "@/lib/products";

/* ============================================================
   ProductGallery — three views of the tee on one stage.
   Rulebook: DESIGN_SYSTEM.md §E (gallerySlide / galleryFade), §F (targets).

   Desktop: a vertical thumbnail rail beside a 4:5 `--surface` stage, with a
   pointer-follow zoom. Phones: the same stage, swiped left/right, with dots.

   Every change — a thumbnail, a swipe or a new colourway — runs the same
   direction-aware wipe: the incoming shot arrives from the side it is
   travelling from, the outgoing one leaves the opposite way.
   ============================================================ */

/** The three stage views, in rail order — the order also drives the wipe direction. */
export const GALLERY_VIEWS = [
  { id: "flat", label: PRODUCT_COPY.viewFlat },
  { id: "model", label: PRODUCT_COPY.viewModel },
  { id: "print", label: PRODUCT_COPY.viewPrint },
] as const;

export type GalleryViewId = (typeof GALLERY_VIEWS)[number]["id"];

/** The stage image's `sizes`, so a phone never downloads the desktop shot. */
const STAGE_SIZES = "(min-width: 1024px) 55vw, 92vw";

const clamp = (min: number, max: number, value: number) => Math.min(Math.max(value, min), max);

type ViewImageProps = {
  product: Product;
  viewId: GalleryViewId;
  /** The above-the-fold shot loads eagerly; the rest wait until they are picked. */
  eager?: boolean;
  /** Empty for the thumbnails, which sit inside a labelled button. */
  alt: string;
};

function ViewImage({ product, viewId, eager = false, alt }: ViewImageProps) {
  const model = viewId === "model";
  const print = viewId === "print";
  const canvas = model ? MODEL_CANVAS : TEE_IMAGE;

  return (
    <Image
      src={model ? product.images.model : product.images.flat}
      alt={alt}
      width={canvas.width}
      height={canvas.height}
      sizes={STAGE_SIZES}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      className={`h-full w-full ${model || print ? "object-cover" : "object-contain"}`}
      style={
        print
          ? { objectPosition: GALLERY.printFocus, transform: `scale(${GALLERY.printZoom})` }
          : undefined
      }
    />
  );
}

type ProductGalleryProps = {
  product: Product;
  view: GalleryViewId;
  /** Wipe direction — `1` forward through the views, `-1` back. */
  dir: number;
  onViewSelect: (view: GalleryViewId, dir: number) => void;
  /** Handed the element wrapping the *current* image: the flight's origin. */
  onStageImage: (element: HTMLDivElement) => void;
};

export function ProductGallery({
  product,
  view,
  dir,
  onViewSelect,
  onStageImage,
}: ProductGalleryProps) {
  const reduced = useReducedMotion();
  const isDesktop = useIsDesktop();
  const hoverCapable = useHoverCapable();

  const index = Math.max(
    0,
    GALLERY_VIEWS.findIndex((entry) => entry.id === view),
  );
  const active = GALLERY_VIEWS[index];

  const stageRef = useRef<HTMLDivElement>(null);

  /* The pointer-follow zoom: desktop pointers only, and never on the print
     crop, which already carries its own magnification. */
  const zoomOn = isDesktop && hoverCapable && !reduced && view !== "print";
  const scale = useSpring(1, PRODUCT.zoomSpring);
  const panX = useSpring(0, PRODUCT.zoomSpring);
  const panY = useSpring(0, PRODUCT.zoomSpring);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!zoomOn) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const maxX = (rect.width * (PRODUCT.zoomScale - 1)) / 2;
    const maxY = (rect.height * (PRODUCT.zoomScale - 1)) / 2;
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    panX.set(clamp(-maxX, maxX, -px * 2 * maxX));
    panY.set(clamp(-maxY, maxY, -py * 2 * maxY));
  };

  const handlePointerEnter = () => {
    if (zoomOn) scale.set(PRODUCT.zoomScale);
  };

  const handlePointerLeave = () => {
    scale.set(1);
    panX.set(0);
    panY.set(0);
  };

  const select = (next: number) => {
    if (next < 0 || next >= GALLERY_VIEWS.length || next === index) return;
    onViewSelect(GALLERY_VIEWS[next].id, next > index ? 1 : -1);
  };

  /* Phones: the release velocity extends the swipe, and only a projection past
     a share of the stage actually changes the view. */
  const handleDragEnd = (_event: unknown, info: PanInfo) => {
    const width = stageRef.current?.getBoundingClientRect().width ?? 0;
    const projected = info.offset.x + info.velocity.x * GALLERY.velocityFactor;
    const threshold = width * GALLERY.dragThreshold;
    if (projected <= -threshold) select(index + 1);
    else if (projected >= threshold) select(index - 1);
  };

  const attachStage = useCallback(
    (element: HTMLDivElement | null) => {
      if (element) onStageImage(element);
    },
    [onStageImage],
  );

  const floating = view === "flat" && hoverCapable && !reduced;

  return (
    <div className="flex gap-4 lg:gap-6">
      {isDesktop && (
        <div className="flex shrink-0 flex-col" style={{ gap: PRODUCT.thumbGap }}>
          {GALLERY_VIEWS.map((entry, entryIndex) => {
            const selected = entryIndex === index;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => select(entryIndex)}
                aria-label={entry.label}
                aria-current={selected}
                className="relative overflow-hidden rounded-media bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                style={{ width: PRODUCT.thumb, height: PRODUCT.thumb }}
              >
                <ViewImage product={product} viewId={entry.id} alt="" />
                {selected && (
                  <motion.span
                    layoutId="gallery-thumb-ring"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-media border border-ink"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div
          ref={stageRef}
          onPointerEnter={handlePointerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className={`relative overflow-hidden rounded-media bg-surface ${
            zoomOn ? "cursor-zoom-in" : ""
          }`}
          style={{ aspectRatio: PRODUCT.stageRatio }}
        >
          {/* The floor shadow sits under the tee and never zooms with it. */}
          {view === "flat" && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 flex justify-center"
              style={{ bottom: GALLERY.shadowBottom }}
            >
              <motion.span
                className="rounded-[50%] bg-ink blur-xl"
                style={{ height: GALLERY.shadowHeight, width: GALLERY.shadowWidth }}
                initial={{ opacity: GALLERY.shadowOpacity, scaleX: 1 }}
                animate={
                  zoomOn
                    ? { opacity: GALLERY.shadowHoverOpacity, scaleX: GALLERY.shadowHoverScaleX }
                    : { opacity: GALLERY.shadowOpacity, scaleX: 1 }
                }
                transition={{ duration: DURATION.base, ease: EASE_OUT_EXPO }}
              />
            </div>
          )}

          {/* The drag layer is separate from the stage so the `--surface` panel
              never slides out from under the tee on a phone. */}
          <motion.div
            className="absolute inset-0"
            drag={isDesktop ? false : "x"}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={GALLERY.dragElastic}
            onDragEnd={handleDragEnd}
            style={{ touchAction: isDesktop ? undefined : "pan-y" }}
          >
            <AnimatePresence custom={dir} initial={false}>
              <motion.div
                key={`${product.id}-${view}`}
                custom={dir}
                variants={reduced ? galleryFade : gallerySlide}
                initial="enter"
                animate="center"
                exit="exit"
                className="absolute inset-0"
              >
                <motion.div style={{ scale, x: panX, y: panY }} className="absolute inset-0">
                  <div ref={attachStage} className="absolute inset-0">
                    <motion.div
                      className="absolute inset-0"
                      style={view === "flat" ? { padding: GALLERY.containPadding } : undefined}
                      animate={floating ? { y: [0, -cardFloat.distance, 0] } : { y: 0 }}
                      transition={{
                        duration: cardFloat.duration,
                        ease: EASE_IN_OUT,
                        repeat: floating ? Infinity : 0,
                      }}
                    >
                      <ViewImage
                        product={product}
                        viewId={view}
                        alt={`${product.name} in ${product.colorName} — ${active.label}`}
                        eager={view === "flat"}
                      />
                    </motion.div>
                  </div>
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>

        {!isDesktop && (
          <div className="mt-4 flex items-center justify-center">
            {GALLERY_VIEWS.map((entry, entryIndex) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => select(entryIndex)}
                aria-label={entry.label}
                aria-current={entryIndex === index}
                className="inline-flex size-11 items-center justify-center rounded-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
              >
                <span
                  aria-hidden="true"
                  className={`h-0.5 w-6 rounded-pill transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] ${
                    entryIndex === index ? "bg-ink" : "bg-line"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductGallery;
