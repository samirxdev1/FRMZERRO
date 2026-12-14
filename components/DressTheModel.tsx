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
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type RefObject,
} from "react";
import FlyingTee from "@/components/FlyingTee";
import LookLayer from "@/components/LookLayer";
import OutfitInfo from "@/components/OutfitInfo";
import shirtTargets from "@/lib/shirt-targets.json";
import {
  MODEL_BASE,
  MODEL_CANVAS,
  OUTFITS,
  TEE_CANVAS,
  formatPrice,
  type Outfit,
} from "@/lib/outfits";
import {
  HINT_OPACITY,
  INFO_EXIT_OPACITY,
  MODEL_EXIT_SCALE,
  SCROLL_TIMELINE,
  TEE_MOTION,
  activeIndexAt,
  buildTimeline,
  enterTransition,
  lookOpacityTrack,
  modelSettleTrack,
  phaseAt,
  stepTrack,
  useTrack,
  wordOpacityTrack,
  wordXTrack,
  type TeeGeometry,
  type Timeline,
} from "@/lib/motion";

const TOTAL = OUTFITS.length;
/** One master timeline for the whole pinned track — see `buildTimeline`. */
const TIMELINE = buildTimeline(TOTAL);

/** Pure geometry, so these tracks are computed once at module scope. */
const LOOK_TRACKS = OUTFITS.map((_, index) => lookOpacityTrack(TIMELINE, index));
const SETTLE_SCALE_TRACK = modelSettleTrack(TIMELINE, 1, TEE_MOTION.settleScale);
const SETTLE_Y_TRACK = modelSettleTrack(TIMELINE, 0, TEE_MOTION.settleY);
const STEP_TRACK = stepTrack(TIMELINE);
const WORD_TRACKS = OUTFITS.map((_, index) => wordOpacityTrack(TIMELINE, index));

/**
 * The landing box, measured per colour by `scripts/measure-shirt.mjs` and handed
 * over in `lib/shirt-targets.json`: centre + size of the worn shirt, sleeves
 * included, as fractions of the shared 3:4 model canvas.
 */
type ShirtTarget = { cx: number; cy: number; w: number; h: number };

/** The colour a flat-tee asset is keyed by — `tee-purple.webp` → `purple`. */
const TEE_COLOR = /-([a-z]+)\.webp$/;

/** The measuring script's documented starting values, if a colour is missing. */
const FALLBACK_TARGET: ShirtTarget = { cx: 0.5, cy: 0.38, w: 0.38, h: 0.33 };

/** Top of the band the shirt was measured in — the tee's `?debug=1` safe line. */
const SAFE_TOP = 0.15;

const DEBUG_RED = "#ff2d55";

function shirtTarget(outfit: Outfit): ShirtTarget {
  const color = TEE_COLOR.exec(outfit.tee)?.[1] ?? "";
  return (shirtTargets as Record<string, ShirtTarget>)[color] ?? FALLBACK_TARGET;
}

/** Every render shares the model canvas, so the frame is the canvas ratio. */
const MODEL_ASPECT = `${MODEL_CANVAS.width} / ${MODEL_CANVAS.height}`;
const MODEL_SIZES = "(min-width: 1024px) 640px, 78vw";
/** Background word parallax, as a share of the viewport width. */
const WORD_DRIFT = 0.06;

const pad = (value: number) => String(value).padStart(2, "0");

/* ------------------------------------------------------------------ */
/*  Measurement                                                        */
/* ------------------------------------------------------------------ */

type Size = { width: number; height: number };

/**
 * Live px size of an element via `ResizeObserver`.
 *
 * The observer reports the *layout* box, so a scaling ancestor never feeds back
 * into the measurement. The initial observation arrives on `observe`, so nothing
 * has to be measured by hand.
 */
function useElementSize<T extends HTMLElement>(ref: RefObject<T | null>): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize((current) =>
        Math.abs(current.width - width) < 0.5 && Math.abs(current.height - height) < 0.5
          ? current
          : { width, height },
      );
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}

/** Temporary tuning aid: add `?debug=1` to the URL. Disabled by default. */
const subscribeToDebugFlag = () => () => {};
const getDebugSnapshot = () =>
  new URLSearchParams(window.location.search).get("debug") === "1";
const getDebugServerSnapshot = () => false;

/**
 * The `?debug=1` flag, read as an external store so SSR stays on the "off"
 * snapshot and hydration never mismatches.
 */
function useDebugMode() {
  return useSyncExternalStore(subscribeToDebugFlag, getDebugSnapshot, getDebugServerSnapshot);
}

/* ------------------------------------------------------------------ */
/*  Entry                                                              */
/* ------------------------------------------------------------------ */

/**
 * Phase 2 hero. The model is pinned with CSS `position: sticky` — the page does
 * not move while the user scrolls; progress drives a single timeline instead: a
 * flat tee flies in from the LEFT, straightens onto his chest, hands off to the
 * render of him wearing it, then the same tee flies back out to the RIGHT as the
 * next one arrives. Scrolling up plays every pixel of that in reverse.
 *
 * Reduced motion gets a static horizontal list of the same data instead — no
 * pin, no flying (DESIGN_SYSTEM.md §E).
 */
export default function DressTheModel({ active }: { active: boolean }) {
  const reduced = useReducedMotion();

  return reduced ? <StaticLooks active={active} /> : <PinnedLooks active={active} />;
}

/* ------------------------------------------------------------------ */
/*  Pinned (default)                                                   */
/* ------------------------------------------------------------------ */

function PinnedLooks({ active }: { active: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const debug = useDebugMode();
  const [index, setIndex] = useState(0);

  const { width: viewportWidth } = useElementSize(sectionRef);
  const { width: modelWidth, height: modelHeight } = useElementSize(modelRef);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, SCROLL_TIMELINE.spring);

  /* React state changes only when the active outfit changes — never per frame.
     It flips at the START of ENTER, so the text matches the arriving tee. */
  useMotionValueEvent(progress, "change", (value) => {
    const next = activeIndexAt(TIMELINE, value);
    setIndex((current) => (current === next ? current : next));
  });

  const stepScale = useTrack(progress, STEP_TRACK);
  const infoOpacity = useTrack(progress, INFO_EXIT_OPACITY);
  const modelScale = useTrack(progress, MODEL_EXIT_SCALE);
  const hintOpacity = useTrack(progress, HINT_OPACITY);

  /* The body's micro-settle multiplies the hand-off scale, and adds a 3px drop. */
  const settleScale = useTrack(progress, SETTLE_SCALE_TRACK);
  const settleY = useTrack(progress, SETTLE_Y_TRACK);
  const stackScale = useTransform(
    [modelScale, settleScale],
    (latest: number[]) => latest[0] * latest[1],
  );

  /* One landing box per colour, in px off the model frame. Rebuilt on resize. */
  const geometries = useMemo<TeeGeometry[]>(
    () =>
      OUTFITS.map((item) => {
        const { cx, cy, w, h } = shirtTarget(item);
        const landScaleX = (w * modelWidth) / TEE_CANVAS.width;

        return {
          modelHeight,
          landX: (cx - 0.5) * modelWidth,
          landY: (cy - 0.5) * modelHeight,
          landScaleX,
          landScaleY: (h * modelHeight) / TEE_CANVAS.height,
          // Far enough out that the tee's flat shape clears the viewport edge.
          offscreen: viewportWidth * 0.6 + landScaleX * TEE_CANVAS.width * TEE_MOTION.flatScale,
        };
      }),
    [modelWidth, modelHeight, viewportWidth],
  );
  const wordDrift = viewportWidth * WORD_DRIFT;

  const outfit = OUTFITS[index];

  return (
    <section
      ref={sectionRef}
      className="pin-track relative bg-ink text-paper"
      style={{ "--pin-outfits": TOTAL } as CSSProperties}
    >
      <div className="pin-panel sticky top-0 overflow-hidden">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: active ? 1 : 0 }}
          transition={enterTransition}
          className="relative h-full"
        >
          <h1 className="sr-only">Dress the model — the FRMZERO AW26 drop</h1>

          {/* Huge outlined collection word, crossfading per outfit. */}
          <div className="pointer-events-none absolute inset-0">
            {OUTFITS.map((item, wordIndex) => (
              <CollectionWord
                key={item.id}
                progress={progress}
                index={wordIndex}
                timeline={TIMELINE}
                drift={wordDrift}
              />
            ))}
          </div>

          <div className="relative mx-auto grid h-full max-w-content grid-cols-12 grid-rows-1 items-center gap-6 px-4 pb-28 md:px-8 lg:gap-8 lg:px-12 lg:pb-0">
            {/* Left — step rail (>=1024px). */}
            <div
              aria-hidden="true"
              className="hidden lg:col-span-2 lg:col-start-1 lg:flex lg:flex-col lg:gap-4 lg:justify-self-start"
            >
              <span className="text-nav font-medium uppercase tabular-nums text-paper/70">
                {pad(index + 1)} / {pad(TOTAL)}
              </span>
              <span className="relative block h-40 w-px bg-paper/20">
                <motion.span
                  style={{ scaleY: stepScale }}
                  className="absolute inset-0 block origin-top bg-accent"
                />
              </span>
            </div>

            {/* Centre — the model stack. */}
            <motion.div
              style={{ scale: stackScale, y: settleY }}
              className="relative col-span-12 flex model-frame items-center justify-center lg:col-span-6 lg:col-start-4 lg:model-frame-wide"
            >
              <div
                ref={modelRef}
                className="relative h-full max-w-full"
                style={{ aspectRatio: MODEL_ASPECT }}
              >
                {/* 1. Elliptical soft floor shadow under the man. */}
                <span
                  aria-hidden="true"
                  style={{ zIndex: 1 }}
                  className="pointer-events-none absolute bottom-0 left-1/2 h-6 w-[68%] -translate-x-1/2 rounded-[50%] bg-paper/10 blur-xl"
                />

                {/* 2. The man himself — always mounted, bottom of the stack. */}
                <Image
                  src={MODEL_BASE}
                  alt="Model standing front-on in the FRMZERO base outfit"
                  fill
                  sizes={MODEL_SIZES}
                  preload
                  style={{ zIndex: 3 }}
                  className="object-contain"
                />

                {/* 3. Looks — always mounted; opacity comes from the timeline only. */}
                {OUTFITS.map((item, lookIndex) => (
                  <LookLayer
                    key={item.id}
                    outfit={item}
                    track={LOOK_TRACKS[lookIndex]}
                    progress={progress}
                    zIndex={10 + lookIndex}
                    active={lookIndex === index}
                    preload={lookIndex === 0}
                    sizes={MODEL_SIZES}
                  />
                ))}

                {/* 4. One flying tee per outfit, above the looks. Never unmounted. */}
                {OUTFITS.map((item, teeIndex) => (
                  <FlyingTee
                    key={item.id}
                    outfit={item}
                    index={teeIndex}
                    timeline={TIMELINE}
                    progress={progress}
                    geometry={geometries[teeIndex]}
                    zIndex={30 + teeIndex}
                    preload={teeIndex === 0}
                  />
                ))}

                {debug && (
                  <ShirtTargetOverlay
                    target={shirtTarget(outfit)}
                    geometry={geometries[index]}
                  />
                )}
              </div>
            </motion.div>

            {/* Right — outfit info. A grid cell on desktop, a bottom strip below it. */}
            <motion.div
              style={{ opacity: infoOpacity }}
              className="absolute inset-x-0 bottom-0 border-t border-paper/15 bg-ink px-4 pb-5 pt-4 lg:static lg:col-span-3 lg:col-start-10 lg:border-0 lg:bg-transparent lg:p-0"
            >
              <OutfitInfo outfit={outfit} />
            </motion.div>
          </div>

          {/* Mobile step dots. */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-20 flex items-center justify-center gap-2 lg:hidden"
          >
            {OUTFITS.map((item, dotIndex) => (
              <span
                key={item.id}
                className={
                  dotIndex === index
                    ? "size-1.5 rounded-pill bg-accent"
                    : "size-1.5 rounded-pill bg-paper/25"
                }
              />
            ))}
          </div>

          {/* Scroll hint. */}
          <motion.div
            style={{ opacity: hintOpacity }}
            className="pointer-events-none absolute inset-x-0 bottom-10 hidden justify-center lg:flex"
          >
            <div className="flex flex-col items-center gap-3">
              <span className="text-nav font-medium uppercase text-paper/70">
                Scroll to dress him
              </span>
              <span aria-hidden="true" className="hint-line" />
            </div>
          </motion.div>
        </motion.div>
      </div>

      {debug && <DebugHud progress={progress} timeline={TIMELINE} />}
    </section>
  );
}

/** One outfit's collection word. Crossfades per outfit, drifting against the tee. */
function CollectionWord({
  progress,
  index,
  timeline,
  drift,
}: {
  progress: MotionValue<number>;
  index: number;
  timeline: Timeline;
  drift: number;
}) {
  const outfit = OUTFITS[index];
  const opacityTrack = WORD_TRACKS[index];
  const xTrack = useMemo(
    () => wordXTrack(timeline, index, drift),
    [timeline, index, drift],
  );

  const opacity = useTrack(progress, opacityTrack);
  const x = useTrack(progress, xTrack);

  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity, x }}
      className="absolute inset-0 flex items-center justify-center"
    >
      <span className="word-outline select-none whitespace-nowrap text-center text-[clamp(6rem,18vw,18rem)] font-bold uppercase leading-none opacity-30">
        {outfit.collectionWord}
      </span>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Debug (?debug=1)                                                   */
/* ------------------------------------------------------------------ */

/**
 * The landing box the tee is aiming for, drawn in the model's own coordinate
 * space: the measured shirt rectangle plus the safe line above which the tee
 * must never rise. The worst case for the tee's top edge is the arc's peak while
 * it is still at its flat scale — the two coincide at the middle of ENTER — so a
 * single closed-form check is exact, not a sample.
 */
function ShirtTargetOverlay({
  target,
  geometry,
}: {
  target: ShirtTarget;
  geometry: TeeGeometry;
}) {
  const safeLine = (SAFE_TOP - 0.5) * geometry.modelHeight;
  const teeTop =
    geometry.landY -
    TEE_MOTION.arc * geometry.modelHeight -
    (TEE_MOTION.flatScale * geometry.landScaleY * TEE_CANVAS.height) / 2;

  return (
    <>
      <span
        aria-hidden="true"
        style={{
          left: `${target.cx * 100}%`,
          top: `${target.cy * 100}%`,
          width: `${target.w * 100}%`,
          height: `${target.h * 100}%`,
          border: `1px solid ${DEBUG_RED}`,
          zIndex: 60,
        }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      />
      <span
        aria-hidden="true"
        style={{
          top: `${SAFE_TOP * 100}%`,
          borderTop: `1px dashed ${DEBUG_RED}`,
          zIndex: 60,
        }}
        className="pointer-events-none absolute inset-x-0"
      />
      {teeTop < safeLine && (
        <span
          style={{ top: `${SAFE_TOP * 100}%`, backgroundColor: DEBUG_RED, zIndex: 61 }}
          className="pointer-events-none absolute left-0 -translate-y-full px-1 font-mono text-[10px] uppercase text-white"
        >
          tee above safe line
        </span>
      )}
    </>
  );
}

/**
 * Fixed readout of `progress`, the segment index, the phase name and the outfit
 * the UI is showing. Written straight into the DOM so it never re-renders React
 * on scroll.
 */
function DebugHud({ progress, timeline }: { progress: MotionValue<number>; timeline: Timeline }) {
  const progressRef = useRef<HTMLSpanElement>(null);
  const segmentRef = useRef<HTMLSpanElement>(null);
  const phaseRef = useRef<HTMLSpanElement>(null);
  const uiRef = useRef<HTMLSpanElement>(null);

  const render = useCallback(
    (value: number) => {
      const { index, phase } = phaseAt(timeline, value);

      if (progressRef.current) progressRef.current.textContent = value.toFixed(3);
      if (segmentRef.current) segmentRef.current.textContent = String(index);
      if (phaseRef.current) phaseRef.current.textContent = phase;
      if (uiRef.current) uiRef.current.textContent = String(activeIndexAt(timeline, value));
    },
    [timeline],
  );

  useEffect(() => render(progress.get()), [progress, render]);
  useMotionValueEvent(progress, "change", render);

  const row = "flex items-baseline justify-between gap-4";

  return (
    <div className="pointer-events-none fixed left-4 top-4 z-[999] min-w-40 rounded-btn bg-black/85 px-3 py-2 font-mono text-[11px] uppercase leading-5 text-white">
      <div className={row}>
        <span className="opacity-60">progress</span>
        <span ref={progressRef}>0.000</span>
      </div>
      <div className={row}>
        <span className="opacity-60">segment</span>
        <span ref={segmentRef}>0</span>
      </div>
      <div className={row}>
        <span className="opacity-60">phase</span>
        <span ref={phaseRef}>beat</span>
      </div>
      <div className={row}>
        <span className="opacity-60">ui index</span>
        <span ref={uiRef}>0</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Reduced motion                                                     */
/* ------------------------------------------------------------------ */

function StaticLooks({ active }: { active: boolean }) {
  return (
    <section className="bg-ink text-paper">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: active ? 1 : 0 }}
        transition={enterTransition}
        className="mx-auto max-w-content px-4 py-24 md:px-8 lg:px-12"
      >
        <h1 className="text-h2 uppercase lg:text-h1">The AW26 looks</h1>
        <p className="mt-4 max-w-md text-body text-paper/70">
          Motion is off, so the four looks are laid out in full instead of being
          pinned and animated.
        </p>

        <ul className="mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4">
          {OUTFITS.map((outfit) => (
            <li
              key={outfit.id}
              className="flex w-[76vw] shrink-0 snap-start flex-col sm:w-[44vw] lg:w-[22vw]"
            >
              <div
                className="relative w-full overflow-hidden rounded-media border border-paper/15"
                style={{ aspectRatio: MODEL_ASPECT }}
              >
                <Image
                  src={outfit.look}
                  alt={`Model wearing the ${outfit.colorName} ${outfit.name}`}
                  fill
                  sizes="(min-width: 1024px) 22vw, (min-width: 640px) 44vw, 76vw"
                  className="object-contain"
                />
              </div>

              <p className="mt-5 text-nav font-medium uppercase text-paper/70">
                {outfit.category}
              </p>
              <h2 className="mt-2 text-h3 uppercase">{outfit.name}</h2>

              <div className="mt-2 flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="size-4 shrink-0 rounded-[3px] border border-paper/25"
                  style={{ backgroundColor: outfit.colorHex }}
                />
                <span className="text-small text-paper/70">{outfit.colorName}</span>
              </div>

              <p className="mt-2 text-body font-medium">{formatPrice(outfit.price)}</p>

              <Link
                href={outfit.href}
                className="mt-5 inline-flex min-h-11 items-center text-nav font-medium uppercase text-paper underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Shop this look
              </Link>
            </li>
          ))}
        </ul>
      </motion.div>
    </section>
  );
}
