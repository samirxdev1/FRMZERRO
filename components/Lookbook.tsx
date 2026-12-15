"use client";

import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
} from "react";
import { Price } from "@/components/ui/Price";
import { LOOKBOOK_COPY } from "@/lib/content";
import { LOOKBOOK, cardReveal, lookbookHeader, revealItem, staggerContainer, useIsDesktop } from "@/lib/motion";
import { MODEL_CANVAS, OUTFITS } from "@/lib/outfits";
import { getProductBySlug } from "@/lib/products";

/* ============================================================
   Lookbook — the horizontal strip of model looks.
   Rulebook: DESIGN_SYSTEM.md §E ("Lookbook"), §B, §C, §F.

   Data is the join of `OUTFITS` (the model renders) with `PRODUCTS` by slug, so
   each look links straight to the tee it wears. From `lg` the section pins and
   the track is scrubbed by scroll progress; phones, tablets and reduced motion
   fall back to a native snap scroller. No wheel hijacking either way.
   ============================================================ */

const VIEWPORT = { once: true, margin: "-80px" } as const;

/** The image panel is `3 / 4`, so `object-cover` fills it exactly. */
const IMAGE_SIZES = `(min-width: 1024px) ${LOOKBOOK.cardWidth}px, ${LOOKBOOK.snapCardVw}vw`;

/** Card-image drift, px — `LOOKBOOK.parallax` of one card's width. */
const PARALLAX_PX = LOOKBOOK.cardWidth * LOOKBOOK.parallax;

/** …plus the cover scale that keeps those `±PARALLAX_PX` from showing an edge. */
const COVER_SCALE = 1 + 2 * LOOKBOOK.parallax;

/** Two digits: "01", "02" … */
const pad = (value: number) => String(value).padStart(2, "0");

type Look = {
  /** 0-based position in the strip. */
  index: number;
  /** The small corner index — "01". */
  label: string;
  name: string;
  colorName: string;
  colorHex: string;
  price: number;
  compareAt?: number;
  href: string;
  /** The worn render on the shared 3:4 canvas. */
  image: string;
  alt: string;
};

/** One look per outfit, resolved against the product it wears. */
const LOOKS: Look[] = OUTFITS.flatMap((outfit, index) => {
  const product = getProductBySlug(outfit.slug);
  if (!product) return [];

  return [
    {
      index,
      label: pad(index + 1),
      name: product.name,
      colorName: product.colorName,
      colorHex: product.colorHex,
      price: product.price,
      compareAt: product.compareAt,
      href: product.href,
      image: product.images.model,
      alt: `${product.name} in ${product.colorName}, worn by the model`,
    },
  ];
});

const TOTAL = LOOKS.length;

/* ---------------- Shared pieces ---------------- */

/**
 * The header block is the first item *inside* the track, so the section reads
 * as one continuous strip rather than a heading stacked above a carousel.
 */
function HeaderBlock({ width, reduced }: { width: number | string; reduced: boolean }) {
  const line = revealItem(reduced, lookbookHeader);

  return (
    <div className="shrink-0" style={{ width }}>
      <div className="overflow-hidden">
        <motion.p
          variants={line}
          className="text-nav font-medium uppercase tracking-nav text-muted"
        >
          {LOOKBOOK_COPY.eyebrow}
        </motion.p>
      </div>
      <div className="mt-2 overflow-hidden">
        <motion.h2 id="lookbook-title" variants={line} className="text-h2 lg:text-h1">
          {LOOKBOOK_COPY.heading}
        </motion.h2>
      </div>
      <div className="mt-3 overflow-hidden">
        <motion.p variants={line} className="max-w-sm text-body text-muted">
          {LOOKBOOK_COPY.intro}
        </motion.p>
      </div>
    </div>
  );
}

/**
 * One look card. The image panel carries the index chip and the parallax; the
 * meta below carries the name, the colour swatch, the price and the text link.
 * The whole card is a single stretched link, so the "Shop this tee" line is an
 * affordance rather than a second focus stop.
 */
function LookCardBody({
  look,
  imageX,
  onImageLoad,
}: {
  look: Look;
  imageX?: MotionValue<number>;
  onImageLoad?: () => void;
}) {
  return (
    <article className="group relative">
      <div
        className="relative overflow-hidden rounded-media bg-surface"
        style={{ aspectRatio: LOOKBOOK.panelRatio }}
      >
        {/* Parallax + cover scale (desktop pin only) → hover zoom. The cover
            scale lives on this wrapper so the inner element's transform stays
            free for the `(hover: hover)` zoom. */}
        <motion.div
          style={imageX ? { x: imageX, scale: COVER_SCALE } : undefined}
          className="absolute inset-0"
        >
          <div
            className="h-full w-full transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-expo)] group-hover:scale-[var(--card-hover)] motion-reduce:transition-none"
            style={{ "--card-hover": LOOKBOOK.hoverScale } as CSSProperties}
          >
            <Image
              src={look.image}
              alt={look.alt}
              width={MODEL_CANVAS.width}
              height={MODEL_CANVAS.height}
              sizes={IMAGE_SIZES}
              loading="lazy"
              onLoad={onImageLoad}
              className="h-full w-full object-cover"
            />
          </div>
        </motion.div>

        <span
          aria-hidden="true"
          className="absolute left-3 top-3 z-20 text-micro uppercase tracking-nav text-muted"
        >
          {look.label}
        </span>
      </div>

      <div className="mt-4">
        <h3 className="text-body font-medium">{look.name}</h3>

        <div className="mt-1 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-4 shrink-0 rounded-[3px] border border-line"
            style={{ backgroundColor: look.colorHex }}
          />
          <span className="text-small text-muted">{look.colorName}</span>
        </div>

        <div className="mt-2">
          <Price value={look.price} compareAt={look.compareAt} />
        </div>

        <span className="mt-3 inline-flex min-h-11 items-center gap-2 text-nav font-medium uppercase tracking-nav">
          <span className="relative inline-block">
            {LOOKBOOK_COPY.shopLink}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover:scale-x-100 motion-reduce:transition-none"
            />
          </span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-in-out)] group-hover:translate-x-1 motion-reduce:transition-none"
          />
        </span>
      </div>

      <Link
        href={look.href}
        aria-label={`${LOOKBOOK_COPY.cardLabel(look.name, look.colorName)} — ${look.label} of ${pad(TOTAL)}`}
        className="absolute inset-0 z-10 rounded-media focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
      />
    </article>
  );
}

/** One card on the pinned track: image parallax only — nothing scales or fades. */
function PinnedCard({
  look,
  progress,
  centerProgress,
  onFocusCard,
  onImageLoad,
}: {
  look: Look;
  progress: MotionValue<number>;
  /** Track progress at which this card sits dead centre. */
  centerProgress: number;
  onFocusCard: (centerProgress: number, event: FocusEvent<HTMLDivElement>) => void;
  onImageLoad: () => void;
}) {
  const span = LOOKBOOK.parallaxSpan;
  const input = [centerProgress - span, centerProgress, centerProgress + span];
  const imageX = useTransform(progress, input, [-PARALLAX_PX, 0, PARALLAX_PX]);

  return (
    <motion.div
      variants={cardReveal}
      style={{ width: LOOKBOOK.cardWidth }}
      onFocus={(event) => onFocusCard(centerProgress, event)}
      className="relative shrink-0"
    >
      <LookCardBody look={look} imageX={imageX} onImageLoad={onImageLoad} />
    </motion.div>
  );
}

/* ---------------- Desktop: the pinned track ---------------- */

function PinnedLookbook() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const [distance, setDistance] = useState(0);
  const [centers, setCenters] = useState<number[]>([]);
  const [viewport, setViewport] = useState(0);
  const [active, setActive] = useState(0);

  /* Track width and item centres, measured — never guessed from the tokens. The
     track carries `LOOKBOOK.edge` padding on both sides, so `scrollWidth` is the
     whole travel and the first / last card always land fully in view. */
  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const vw = window.innerWidth;
    setViewport(vw);
    setDistance(Math.max(0, track.scrollWidth - vw));
    setCenters(
      Array.from(track.children).map((child) => {
        const el = child as HTMLElement;
        return el.offsetLeft + el.offsetWidth / 2;
      }),
    );
  }, []);

  /* Measured before paint, then re-measured whenever geometry can change: a
     track resize, a window resize, an image decoding, a webfont landing. */
  useLayoutEffect(() => {
    measure();
    const track = trackRef.current;
    if (!track) return;

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    window.addEventListener("resize", measure);
    void document.fonts?.ready.then(measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  /* One master progress value; every card layer is a `useTransform` off it. */
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: [...LOOKBOOK.offset] });
  const smooth = useSpring(scrollYProgress, LOOKBOOK.spring);
  /* 1px of scroll ≈ 1px of travel, with a short hold at each end so the first
     and last card rest fully visible instead of snapping past. */
  const x = useTransform(smooth, [0, 0.05, 0.95, 1], [0, 0, -distance, -distance]);

  const centerProgressOf = useCallback(
    (center: number) => (distance > 0 ? (center - viewport / 2) / distance : 0.5),
    [distance, viewport],
  );

  /* The counter only re-renders when the nearest card actually changes. */
  useMotionValueEvent(smooth, "change", (value) => {
    if (distance <= 0 || centers.length === 0) return;

    let best = 0;
    let bestDistance = Infinity;
    for (let i = 1; i < centers.length; i += 1) {
      const gap = Math.abs(centerProgressOf(centers[i]) - value);
      if (gap < bestDistance) {
        bestDistance = gap;
        best = i - 1;
      }
    }
    setActive((current) => (current === best ? current : best));
  });

  /* Tab to an off-screen card → bring it to the centre of the pin. */
  const onFocusCard = useCallback(
    (target: number, event: FocusEvent<HTMLDivElement>) => {
      const element = event.currentTarget;
      const section = sectionRef.current;
      if (!section || distance <= 0 || event.target !== element && !element.contains(event.target as Node)) {
        return;
      }

      const rect = element.getBoundingClientRect();
      if (rect.left >= 0 && rect.right <= window.innerWidth) return;

      const top = section.getBoundingClientRect().top + window.scrollY;
      const progress = Math.min(Math.max(target, 0), 1);
      window.scrollTo({
        top: top + progress * distance,
        behavior: reduced ? "auto" : "smooth",
      });
    },
    [distance, reduced],
  );

  return (
    <section
      ref={sectionRef}
      id="lookbook"
      aria-labelledby="lookbook-title"
      className="lookbook-pin relative bg-paper text-ink"
      style={{ "--lookbook-distance": distance } as CSSProperties}
    >
      <div className="pin-panel sticky top-0 flex items-center overflow-hidden">
        <motion.div
          ref={trackRef}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
          variants={staggerContainer(LOOKBOOK.stagger)}
          style={{ x, gap: LOOKBOOK.gap, paddingLeft: LOOKBOOK.edge, paddingRight: LOOKBOOK.edge }}
          className="flex w-max shrink-0 items-center will-change-transform"
        >
          <HeaderBlock width={LOOKBOOK.headerWidth} reduced={!!reduced} />

          {LOOKS.map((look, index) => (
            <PinnedCard
              key={look.href}
              look={look}
              progress={smooth}
              centerProgress={centerProgressOf(centers[index + 1] ?? viewport / 2)}
              onFocusCard={onFocusCard}
              onImageLoad={measure}
            />
          ))}
        </motion.div>

        {/* Rail + counter, pinned to the bottom of the panel. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 md:px-8 lg:px-12">
          <div className="relative h-px w-full bg-line">
            <motion.span style={{ scaleX: smooth }} className="absolute inset-0 origin-left bg-accent" />
          </div>
          <div className="mt-3 mb-6 flex justify-end">
            <span className="text-micro uppercase tracking-nav text-muted tabular-nums" aria-live="polite">
              {pad(active + 1)} / {pad(TOTAL)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Phones, tablets & reduced motion: native snap scroller ---------------- */

function SnapLookbook({ reduced }: { reduced: boolean }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const [active, setActive] = useState(0);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  /* Read the scroll position once per frame, then set state only when the
     nearest card actually changes — so a fast swipe never floods React. */
  const handleScroll = useCallback(() => {
    if (frameRef.current) return;

    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      const scroller = scrollerRef.current;
      if (!scroller) return;

      const anchor = scroller.scrollLeft + scroller.clientWidth / 2;
      let best = 1;
      let bestDistance = Infinity;

      Array.from(scroller.children).forEach((child, index) => {
        const el = child as HTMLElement;
        const gap = Math.abs(el.offsetLeft + el.offsetWidth / 2 - anchor);
        if (gap < bestDistance) {
          bestDistance = gap;
          best = index;
        }
      });

      // The first child is the header block, so looks start at 1.
      setActive((current) => {
        const next = Math.max(0, best - 1);
        return current === next ? current : next;
      });
    });
  }, []);

  const goTo = (index: number) => {
    const scroller = scrollerRef.current;
    const card = scroller?.children[index + 1] as HTMLElement | undefined;
    if (!scroller || !card) return;

    scroller.scrollTo({
      left: card.offsetLeft - LOOKBOOK.edge,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  return (
    <section id="lookbook" aria-labelledby="lookbook-title" className="bg-paper py-16 text-ink lg:py-24">
      <motion.div
        ref={scrollerRef}
        onScroll={handleScroll}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        variants={staggerContainer(LOOKBOOK.stagger)}
        className="no-scrollbar flex snap-x snap-mandatory items-start overflow-x-auto scroll-px-4 px-4 pb-2 md:scroll-px-8 md:px-8"
        style={{ gap: LOOKBOOK.gap, overscrollBehaviorX: "contain" }}
      >
        <HeaderBlock width={`${LOOKBOOK.snapCardVw}vw`} reduced={reduced} />

        {LOOKS.map((look) => (
          <motion.div
            key={look.href}
            variants={cardReveal}
            className="shrink-0 snap-start"
            style={{ width: `${LOOKBOOK.snapCardVw}vw` }}
          >
            <LookCardBody look={look} />
          </motion.div>
        ))}
      </motion.div>

      <div className="mt-6 flex justify-center gap-2">
        {LOOKS.map((look, index) => (
          <button
            key={look.href}
            type="button"
            onClick={() => goTo(index)}
            aria-label={`Go to look ${pad(index + 1)}, ${look.name} in ${look.colorName}`}
            aria-current={index === active}
            className="inline-flex size-11 items-center justify-center rounded-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            <span
              aria-hidden="true"
              className={`h-0.5 w-6 rounded-pill transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] motion-reduce:transition-none ${
                index === active ? "bg-ink" : "bg-line"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Lookbook() {
  const reduced = useReducedMotion();
  const isDesktop = useIsDesktop();

  // The pin needs a real pointer-less, motion-allowing desktop viewport.
  if (isDesktop && !reduced) return <PinnedLookbook />;
  return <SnapLookbook reduced={!!reduced} />;
}
