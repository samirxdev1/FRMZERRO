"use client";

import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useVelocity,
} from "framer-motion";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BRANDS, type Brand } from "@/lib/brands";
import { MARQUEE, fadeUp, revealItem, useHoverCapable } from "@/lib/motion";

/** Reveal once, a touch before the strip reaches the fold. */
const VIEWPORT = { once: true, margin: "-80px" } as const;

/** Soft fade at both edges so logos never pop in or out. */
const EDGE_MASK =
  "linear-gradient(to right, transparent, black 12%, black 88%, transparent)";

const MASK_STYLE: CSSProperties = {
  height: MARQUEE.height,
  maskImage: EDGE_MASK,
  WebkitMaskImage: EDGE_MASK,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

type BrandMarqueeProps = {
  /** Travel direction. Defaults to `"left"`. */
  direction?: "left" | "right";
  /** Base travel speed, px/s. Defaults to `MARQUEE.speed`. */
  speed?: number;
  /** Pause while hovered (hover-capable pointers only). Defaults to `true`. */
  pauseOnHover?: boolean;
};

/**
 * One continuous line of brand logos, directly below the product grid.
 *
 * The track is a single `MotionValue` advanced in `useAnimationFrame` from the
 * frame's own delta time — so a 144Hz screen and a 60Hz screen travel the same
 * px/s — and wrapped with a modulo of one measured logo set, which is what makes
 * the loop seamless. Page scroll velocity nudges the speed (and briefly reverses
 * it on the way up) through a capped spring. Everything reduced-motion gets the
 * static, wrapped, centred row instead.
 */
export default function BrandMarquee({
  direction = "left",
  speed = MARQUEE.speed,
  pauseOnHover = true,
}: BrandMarqueeProps) {
  const reduced = useReducedMotion() ?? false;

  return (
    <section aria-label="Brands" className="bg-paper pb-16 lg:pb-24">
      <div className="mx-auto w-full max-w-content px-4 md:px-8 lg:px-12">
        <p className="text-nav font-medium uppercase tracking-nav text-muted">As seen with</p>
      </div>

      <motion.div
        variants={revealItem(reduced, fadeUp)}
        initial="hidden"
        whileInView="show"
        viewport={VIEWPORT}
        className="mt-5 border-y border-line bg-paper"
      >
        {reduced ? (
          <StaticRow />
        ) : (
          <MarqueeTrack direction={direction} speed={speed} pauseOnHover={pauseOnHover} />
        )}
      </motion.div>
    </section>
  );
}

/** Reduced motion: no movement — a static, wrapped, centred row. */
function StaticRow() {
  return (
    <div className="px-4 py-8 md:px-8 lg:px-12">
      <ul className="flex flex-wrap items-center justify-center gap-x-16 gap-y-8">
        {BRANDS.map((brand) => (
          <li key={brand.id} className="flex items-center">
            <BrandLogo brand={brand} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function MarqueeTrack({
  direction,
  speed,
  pauseOnHover,
}: Required<BrandMarqueeProps>) {
  const hoverCapable = useHoverCapable();

  const containerRef = useRef<HTMLDivElement>(null);
  const setRef = useRef<HTMLUListElement>(null);
  /** Width of ONE logo set, px — the modulo for the seamless wrap. */
  const setWidth = useRef(0);

  const x = useMotionValue(0);
  const [setCount, setSetCount] = useState(2);
  const [hovered, setHovered] = useState(false);

  const inView = useInView(containerRef);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(velocity, MARQUEE.spring);

  /* Measure one set and decide how many copies are needed to cover the strip. */
  useEffect(() => {
    const container = containerRef.current;
    const set = setRef.current;
    if (!container || !set) return;

    const measure = () => {
      setWidth.current = set.offsetWidth;
      if (container.clientWidth <= 0 || setWidth.current <= 0) return;
      const needed = Math.ceil(container.clientWidth / setWidth.current) + 1;
      setSetCount((current) => (current === needed ? current : Math.max(2, needed)));
    };

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(set);
    measure();
    return () => observer.disconnect();
  }, []);

  useAnimationFrame((_, delta) => {
    if (!inView) return;
    if (pauseOnHover && hoverCapable && hovered) return;

    const seconds = delta / 1000;
    let next = x.get();

    // Base travel, signed by direction.
    const base = direction === "left" ? -speed : speed;
    // Scroll velocity: positive scrolls down (speeds up in the same direction),
    // negative scrolls up (slows, then briefly reverses). Capped at 3×.
    const factor = clamp(
      1 + (smoothVelocity.get() / MARQUEE.velocityReference) * MARQUEE.velocityFactor,
      -1,
      MARQUEE.velocityFactor + 1,
    );
    next += base * factor * seconds;

    // Keep x inside (-setWidth, 0] so the copies always cover the strip.
    const width = setWidth.current;
    if (width > 0) {
      next %= width;
      if (next > 0) next -= width;
    }
    x.set(next);
  });

  return (
    <div
      ref={containerRef}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="relative overflow-hidden"
      style={MASK_STYLE}
    >
      {/* Transform-only track: the whole animation lives on this one node. */}
      <motion.div style={{ x }} className="flex h-full items-center will-change-transform">
        {Array.from({ length: setCount }, (_, index) => (
          <ul
            key={index}
            ref={index === 0 ? setRef : undefined}
            aria-hidden={index > 0 || undefined}
            className="flex h-full shrink-0 items-center"
          >
            {BRANDS.map((brand) => (
              <li
                key={brand.id}
                className="flex shrink-0 items-center"
                style={{ paddingInlineEnd: MARQUEE.gap }}
              >
                <BrandLogo brand={brand} decorative={index > 0} />
              </li>
            ))}
          </ul>
        ))}
      </motion.div>
    </div>
  );
}

/** One monochrome wordmark. Duplicated copies are decorative (hidden from AT). */
function BrandLogo({ brand, decorative = false }: { brand: Brand; decorative?: boolean }) {
  const { Logo, name } = brand;

  return (
    <Logo
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      role={decorative ? "presentation" : "img"}
      style={{ height: MARQUEE.logoHeight, width: "auto" }}
      className="text-muted transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:text-ink motion-reduce:transition-none"
    />
  );
}
