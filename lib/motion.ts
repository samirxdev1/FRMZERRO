import { cubicBezier, useReducedMotion, useSpring, useTransform, type MotionValue } from "framer-motion";
import type { Transition, Variants } from "framer-motion";
import { useCallback, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";

/* ============================================================
   Motion tokens — the only place motion values are defined.
   Rulebook: DESIGN_SYSTEM.md §E
   ============================================================ */

/** Easing tokens. */
export const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

/**
 * The same curves as functions. `useTransform` takes easing *functions* (not a
 * bezier tuple), so the scroll timeline reads from these rather than the arrays.
 */
export const easeOutExpo = cubicBezier(...EASE_OUT_EXPO);
export const easeInOut = cubicBezier(...EASE_IN_OUT);

/** Duration tokens, in seconds. */
export const DURATION = {
  fast: 0.2,
  base: 0.4,
  slow: 0.8,
  intro: 2.2,
} as const;

/** Stagger between sibling items, in seconds. */
export const STAGGER = {
  tight: 0.06,
  base: 0.08,
  loose: 0.1,
} as const;

/** Touch tap feedback (§E). */
export const TAP_SCALE = 0.97;

/**
 * Intro sequence timeline, in seconds.
 * letters + line finish, then the wipe starts — total ≈ DURATION.intro.
 */
export const INTRO_TIMELINE = {
  lettersDelay: 0.15,
  lineDelay: 0.6,
  wipeDelay: 1.5,
  wipeDuration: DURATION.slow,
} as const;

/* ---------------- Shared transitions ---------------- */

export const enterTransition: Transition = { duration: DURATION.base, ease: EASE_OUT_EXPO };
export const moveTransition: Transition = { duration: DURATION.base, ease: EASE_IN_OUT };
export const fastTransition: Transition = { duration: DURATION.fast, ease: EASE_IN_OUT };

/* ---------------- Reveal variants ---------------- */

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: enterTransition },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: enterTransition },
};

export const fadeDown: Variants = {
  hidden: { opacity: 0, y: -16 },
  show: { opacity: 1, y: 0, transition: enterTransition },
};

/** Masked slide-up. The parent must clip with `overflow-hidden`. */
export const maskUp: Variants = {
  hidden: { y: "115%" },
  show: { y: "0%", transition: { duration: DURATION.slow, ease: EASE_OUT_EXPO } },
};

/** Reduced-motion fallback: a simple, fast fade. */
export const softFade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: fastTransition },
};

/** Stagger parent. Pass `0` to disable staggering (reduced motion). */
export function staggerContainer(stagger: number = STAGGER.base, delayChildren = 0): Variants {
  return { hidden: {}, show: { transition: { staggerChildren: stagger, delayChildren } } };
}

/** Pick a transform-safe variant, honouring `prefers-reduced-motion`. */
export function revealItem(reduced: boolean | null, variant: Variants = fadeUp): Variants {
  return reduced ? softFade : variant;
}

/* ---------------- Composed containers ---------------- */

export const navContainer = staggerContainer(STAGGER.base);
export const heroContainer = staggerContainer(STAGGER.base, STAGGER.loose);
export const drawerContainer = staggerContainer(STAGGER.tight, STAGGER.loose);

/* ---------------- Product cards (DESIGN_SYSTEM.md §E) ---------------- */

/** Grid card entrance: fades and slides up 32px, ease-out-expo. */
export const cardReveal: Variants = {
  hidden: { opacity: 0, y: 32 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } },
};

/**
 * The image-area wipe. Nested inside a card, so it inherits the card's reveal
 * state and runs with it — a clip-path inset, never a layout change.
 */
export const maskReveal: Variants = {
  hidden: { clipPath: "inset(0% 0% 100% 0%)" },
  show: {
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: DURATION.slow, ease: EASE_OUT_EXPO },
  },
};

/** Grid / header reveal parent — children stagger by `stagger.base` (0.08s). */
export const cardContainer = staggerContainer(STAGGER.base);

/** Pointer tilt toward the cursor, on the card's image wrapper. */
export const hoverTilt = {
  /** Maximum rotateX / rotateY, degrees. */
  max: 6,
  /** Perspective on the tilting wrapper, px. */
  perspective: 800,
  /** Spring that softens the raw pointer position. */
  spring: { stiffness: 150, damping: 18, mass: 0.4 },
} as const;

/** Idle tee float, disabled on touch and under reduced motion. */
export const cardFloat = {
  /** Peak travel, px. */
  distance: 6,
  /** One full cycle, seconds. */
  duration: 5,
  /** Added per card index so the grid never breathes in unison, seconds. */
  step: 0.6,
} as const;

/* ---------------- Brand marquee (DESIGN_SYSTEM.md §E) ---------------- */

export const MARQUEE = {
  /** Base travel speed, px/s. */
  speed: 60,
  /** Extra travel at full scroll velocity — the ceiling is `1 + 2` = 3×. */
  velocityFactor: 2,
  /** Scroll velocity, px/s, at which that ceiling is reached. */
  velocityReference: 1200,
  /** Scroll-velocity smoothing — keeps the speed change gentle. */
  spring: { stiffness: 300, damping: 40, mass: 0.6 },
  /** Strip height, px. */
  height: 96,
  /** Logo height, px (within the 28–36px band). */
  logoHeight: 32,
  /** Gap between logos, px. */
  gap: 64,
} as const;

/* ---------------- Add to cart (DESIGN_SYSTEM.md §E) ---------------- */

/**
 * One multiplier for the entire add-to-cart choreography. Every duration below
 * is already multiplied by it — raise it once to slow the whole sequence down
 * (`1.25` = 25% slower). Geometry (scales, angles, px) is never scaled.
 */
export const ADD_TO_CART_SPEED = 1;

/** Base timings, seconds / px — before `ADD_TO_CART_SPEED` and `?slowmo`. */
const ADD_TO_CART_BASE = {
  /** 1 · Press — the tee lifts as the label swaps to "Adding". */
  press: 0.18,
  /** 2 · Pick up — the clone appears over the source; the source vanishes. */
  pickup: 0.27,
  /** 3 · Flight — `clamp(min, max, distance × perPx)`, seconds. */
  flightMin: 1.1,
  flightMax: 1.7,
  flightPerPx: 1 / 900,
  /** 4 · Land — the icon / badge reaction (the flight's final beat). */
  land: 0.15,
  /** 5 · Settle — the pause after landing, before "Added" and the drawer. */
  settle: 0.25,
  /** The source tee's press lift. */
  pressScale: 1.04,
  pressLift: 6,
  /** The clone's pick-up pose, held until the flight begins. */
  pickupRotate: -4,
  pickupScale: 1.06,
  /** Flight arc: `clamp(min, max, distance × factor)`, px. */
  arcMin: 60,
  arcMax: 120,
  arcFactor: 0.12,
  /** Flight rotation: pick-up → mid-flight → landing, degrees. */
  rotateMid: -14,
  rotateEnd: -6,
  /** The clone holds full opacity until this share of the flight. */
  fadeAt: 0.88,
  /** Landing: the badge pulse and the cart icon's up-nudge. */
  badge: 0.35,
  nudge: 3,
  /** Settle: the source tee fades back in, seconds. */
  settleFade: 0.4,
  /** How long "Added" + the check stay up before the button resets, ms. */
  addedMs: 2000,
  /** Reduced motion — the "Adding" hold before an in-place landing, seconds. */
  reducedAdding: 0.4,
} as const;

/** The concrete numbers for one add-to-cart sequence. */
export type AddToCartTimings = {
  press: number;
  pickup: number;
  flight: { min: number; max: number; perPx: number };
  land: number;
  settle: number;
  pressScale: number;
  pressLift: number;
  pickupRotate: number;
  pickupScale: number;
  arc: { min: number; max: number; factor: number };
  rotate: { mid: number; end: number };
  fadeAt: number;
  badge: number;
  nudge: number;
  settleFade: number;
  addedMs: number;
  reducedAdding: number;
};

/**
 * Resolve the sequence's timings. `multiplier` is the dev-only `?slowmo`
 * factor; every *duration* moves by it (and by `ADD_TO_CART_SPEED`), while the
 * geometry stays fixed.
 */
export function addToCartTimings(multiplier = 1): AddToCartTimings {
  const m = ADD_TO_CART_SPEED * multiplier;
  const b = ADD_TO_CART_BASE;

  return {
    press: b.press * m,
    pickup: b.pickup * m,
    flight: { min: b.flightMin * m, max: b.flightMax * m, perPx: b.flightPerPx * m },
    land: b.land * m,
    settle: b.settle * m,
    badge: b.badge * m,
    settleFade: b.settleFade * m,
    addedMs: b.addedMs * m,
    reducedAdding: b.reducedAdding * m,
    pressScale: b.pressScale,
    pressLift: b.pressLift,
    pickupRotate: b.pickupRotate,
    pickupScale: b.pickupScale,
    arc: { min: b.arcMin, max: b.arcMax, factor: b.arcFactor },
    rotate: { mid: b.rotateMid, end: b.rotateEnd },
    fadeAt: b.fadeAt,
    nudge: b.nudge,
  };
}

/** The default timings (speed 1, no slow-mo) — also the DESIGN_SYSTEM record. */
export const ADD_TO_CART = addToCartTimings();

/** Flight duration, seconds, for a source → cart-icon distance in px. */
export function flightDuration(distance: number, t: AddToCartTimings = ADD_TO_CART): number {
  return Math.min(Math.max(distance * t.flight.perPx, t.flight.min), t.flight.max);
}

/** How long the navbar stays pinned after a flight lands, ms. */
export const NAVBAR_PIN_RELEASE_MS = 1500;

/** The mini-cart drawer: slides in from the right. */
export const drawerSlide: Variants = {
  hidden: { x: "100%" },
  show: { x: "0%", transition: { duration: 0.6, ease: EASE_OUT_EXPO } },
  exit: { x: "100%", transition: { duration: 0.6, ease: EASE_OUT_EXPO } },
};

/**
 * One cart row arriving (also reused by the spotlight's detail column).
 * `exit` is the cart page's remove: the row slips out to the right and fades.
 */
export const rowEnter: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } },
  exit: { opacity: 0, x: 24, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } },
};

/** The cart summary arriving from the right, once the rows have landed. */
export const summaryEnter: Variants = {
  hidden: { opacity: 0, x: 24 },
  show: { opacity: 1, x: 0, transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } },
};

/** A rolling number — quantity steppers and the animated totals. */
export const numberRoll = {
  /** Time for the number to settle, seconds. */
  duration: 0.5,
  ease: EASE_OUT_EXPO,
  /** Masked-slide offsets for an increase / decrease. */
  up: { from: "100%", to: "0%" },
  down: { from: "-100%", to: "0%" },
} as const;

/** The "you forgot a size" shake on the size selector. */
export const shake = {
  x: [0, -6, 6, -4, 4, 0],
  duration: 0.35,
  ease: EASE_IN_OUT,
} as const;

/** The cart badge pulse when a flight lands (no bounce). */
export const badgePulse = {
  scale: [1, 1.25, 1] as const,
  duration: ADD_TO_CART.badge,
  ease: EASE_OUT_EXPO,
  /** The cart icon's small up-nudge, px, on landing. */
  nudge: ADD_TO_CART.nudge,
} as const;

/** The cart's counting numbers (line totals, summary). `useSpring` + `useTransform`. */
export const countSpring = {
  /** Time for a value to settle on its new number, seconds. */
  duration: 0.5,
  /** No overshoot — a price must never bounce (DESIGN_SYSTEM.md §E). */
  bounce: 0,
} as const;

/** In-page cart feedback timings, ms. */
export const CART_FEEDBACK = {
  /** How long the "Item removed" undo toast stays up. */
  toastMs: 5000,
  /** How long a just-added mini-cart line stays outlined. */
  highlightMs: 1200,
} as const;

/* ---------------- Colour spotlight (DESIGN_SYSTEM.md §E) ---------------- */

export const SPOTLIGHT = {
  /** How far the tee slides during a colour change, as a share of the stage. */
  slide: 0.18,
  /** How far the outlined colour word parallaxes against the tee, as a share. */
  wordShift: 0.1,
  /** Colour-change duration, seconds. */
  colourDuration: 0.6,
  /** Reduced-motion crossfade duration, seconds. */
  reducedDuration: 0.3,
  /** Scroll-linked tee rotation band, degrees. */
  rotate: { from: -4, to: 4 },
  /** Scroll-linked vertical drift, px. */
  drift: 24,
  /** Smoothing for the scroll-linked values. */
  spring: { stiffness: 120, damping: 24, mass: 0.5 } as const,
} as const;

/**
 * The spotlight tee through a colour change. The new colour always enters from
 * the direction of travel and the previous one leaves the opposite way — the
 * same rule the hero uses, reversed when the user picks an earlier colour.
 * `AnimatePresence` reads `custom` (the direction) for both in and out.
 */
export const spotlightTee: Variants = {
  enter: (dir: number) => ({
    x: `${(dir >= 0 ? -1 : 1) * SPOTLIGHT.slide * 100}%`,
    clipPath: dir >= 0 ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)",
  }),
  center: {
    x: "0%",
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: SPOTLIGHT.colourDuration, ease: EASE_OUT_EXPO },
  },
  exit: (dir: number) => ({
    x: `${(dir >= 0 ? 1 : -1) * SPOTLIGHT.slide * 100}%`,
    clipPath: dir >= 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)",
    transition: { duration: SPOTLIGHT.colourDuration, ease: EASE_OUT_EXPO },
  }),
};

/** The huge outlined colour name: a crossfade with a small opposite parallax. */
export const spotlightWord: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: `${(dir >= 0 ? 1 : -1) * SPOTLIGHT.wordShift * 100}%` }),
  center: {
    opacity: 1,
    x: "0%",
    transition: { duration: SPOTLIGHT.colourDuration, ease: EASE_OUT_EXPO },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: `${(dir >= 0 ? -1 : 1) * SPOTLIGHT.wordShift * 100}%`,
    transition: { duration: SPOTLIGHT.colourDuration, ease: EASE_OUT_EXPO },
  }),
};

/** Reduced motion: the colour change drops to a plain crossfade. */
export const spotlightFade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: SPOTLIGHT.reducedDuration, ease: EASE_IN_OUT } },
  exit: { opacity: 0, transition: { duration: SPOTLIGHT.reducedDuration, ease: EASE_IN_OUT } },
};

/* ---------------- Lookbook (DESIGN_SYSTEM.md §E) ---------------- */

/**
 * The pinned horizontal lookbook. From `lg` the section pins and the track is
 * scrubbed by scroll progress; phones, tablets and reduced motion fall back to
 * a native snap scroller. Card widths live here too, so the track's geometry is
 * one record and never a set of inline pixel numbers.
 */
export const LOOKBOOK = {
  /** `useScroll` offset — the pin runs from the section's top to its bottom. */
  offset: ["start start", "end end"] as const,
  /** Smoothing applied to the raw scrub progress. */
  spring: { stiffness: 70, damping: 24, mass: 0.6 } as const,
  /** Gap between track items, px. */
  gap: 24,
  /** Desktop card width, px. */
  cardWidth: 400,
  /** Desktop header-block width, px — the first item in the strip. */
  headerWidth: 460,
  /** Track padding each side, px (matches the section's `lg:px-12`). */
  edge: 48,
  /** The card's image panel ratio, `3 / 4`. */
  panelRatio: "3 / 4",
  /** Parallax: the card image drifts this share of the card width… */
  parallax: 0.06,
  /** …over this many progress units either side of the card's centre. */
  parallaxSpan: 0.3,
  /** The card nearest the viewport centre → focus; its neighbours rest. */
  focusScale: 1,
  restScale: 0.96,
  focusOpacity: 1,
  restOpacity: 0.7,
  /** Card image zoom under `(hover: hover)`. */
  hoverScale: 1.04,
  /** Reveal stagger on first view, s. */
  stagger: 0.08,
  /** Phones / tablets: the snap scroller's card width, vw. */
  snapCardVw: 78,
  /** How long a keyboard focus scroll takes, ms (0 = instant). */
  focusScrollMs: 0,
} as const;

/** A masked slide-up for the lookbook header lines. */
export const lookbookHeader: Variants = {
  hidden: { y: "115%" },
  show: { y: "0%", transition: { duration: DURATION.slow, ease: EASE_OUT_EXPO } },
};

/* ---------------- Product detail page (DESIGN_SYSTEM.md §E) ---------------- */

/**
 * The dynamic product page: the gallery's staged image swap, the details column
 * and the sticky mobile bar. Geometry (ratios, the zoom factor) lives here too,
 * so no component carries its own pixel number.
 */
export const PRODUCT = {
  /** The details column sticks below the 72px navbar, px. */
  stickyTop: 96,
  /** The main stage ratio, `4 / 5`. */
  stageRatio: "4 / 5",
  /** Desktop thumbnail rail: the thumb box, px, and the gap between thumbs. */
  thumb: 64,
  thumbGap: 12,
  /** Full-bleed zoom on the "print detail" view. */
  zoomScale: 1.8,
  /** The zoom pan follows the pointer through this spring. */
  zoomSpring: { stiffness: 150, damping: 22, mass: 0.4 } as const,
  /** Tabs: the panel's 12px slide + duration; the indicator's slide. */
  panelOffset: 12,
  panelDuration: DURATION.base,
  indicatorDuration: DURATION.fast,
  /** The sticky mobile add-to-cart bar's slide. */
  barDuration: DURATION.base,
  /** Breadcrumb / details reveal stagger. */
  stagger: STAGGER.base,
} as const;

/** A tab panel: fades and slides 12px — the panels share a grid cell, so there is never a height change. */
export const tabPanel: Variants = {
  hidden: { opacity: 0, y: PRODUCT.panelOffset },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: PRODUCT.panelDuration, ease: EASE_OUT_EXPO },
  },
};

/** Reduced motion: the tab panel drops to a plain fade. */
export const tabPanelReduced: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: fastTransition },
};

/** The sticky mobile add-to-cart bar, sliding up from the bottom edge. */
export const stickyBar: Variants = {
  hidden: { y: "100%" },
  show: { y: "0%", transition: { duration: PRODUCT.barDuration, ease: EASE_OUT_EXPO } },
  exit: { y: "100%", transition: { duration: PRODUCT.barDuration, ease: EASE_OUT_EXPO } },
};

/* ---------------- Product gallery (DESIGN_SYSTEM.md §E) ---------------- */

/**
 * The gallery stage: the direction-aware clip-path wipe, the print-detail crop
 * and the phone carousel's snap. Geometry lives here too, so the component
 * never carries its own pixel or percentage.
 */
export const GALLERY = {
  /** How far an image slides while it is wiped away, as a share of the stage. */
  slide: 0.08,
  /** The view-change wipe duration, seconds. */
  swapDuration: 0.6,
  /** The print-detail view: the focus point on the flat shot… */
  printFocus: "50% 34%",
  /** …and the zoom applied around it. */
  printZoom: 2.2,
  /** The `object-contain` view's inset inside the stage. */
  containPadding: "11%",
  /** The floor shadow under the flat tee — opacity at rest, and under the pointer. */
  shadowOpacity: 0.12,
  shadowHoverOpacity: 0.18,
  /** …plus its geometry: how far above the stage's bottom edge it sits, and its box. */
  shadowBottom: "9%",
  shadowHeight: 20,
  shadowWidth: "46%",
  /** The shadow narrows slightly as the tee lifts toward the pointer. */
  shadowHoverScaleX: 0.86,
  /** Phones: how far the release velocity extends the projected carousel stop. */
  velocityFactor: 0.15,
  /** Phones: how far a swipe must project — as a share of the stage — to change view. */
  dragThreshold: 0.2,
  /** Phones: how far past the stage edge the stage can be pulled, as a share of width. */
  dragElastic: 0.18,
} as const;

/**
 * The stage's direction-aware wipe. The new image always enters from the side it
 * is travelling from and the previous one leaves the opposite way — the same
 * rule the spotlight uses, reversed when the user picks an earlier view.
 * `AnimatePresence` reads `custom` (the direction) for both in and out.
 */
export const gallerySlide: Variants = {
  enter: (dir: number) => ({
    x: `${(dir >= 0 ? -1 : 1) * GALLERY.slide * 100}%`,
    clipPath: dir >= 0 ? "inset(0% 100% 0% 0%)" : "inset(0% 0% 0% 100%)",
  }),
  center: {
    x: "0%",
    clipPath: "inset(0% 0% 0% 0%)",
    transition: { duration: GALLERY.swapDuration, ease: EASE_OUT_EXPO },
  },
  exit: (dir: number) => ({
    x: `${(dir >= 0 ? 1 : -1) * GALLERY.slide * 100}%`,
    clipPath: dir >= 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)",
    transition: { duration: GALLERY.swapDuration, ease: EASE_OUT_EXPO },
  }),
};

/** Reduced motion: the view change drops to a plain crossfade. */
export const galleryFade: Variants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: DURATION.base, ease: EASE_IN_OUT } },
  exit: { opacity: 0, transition: { duration: DURATION.base, ease: EASE_IN_OUT } },
};

/* ---------------- Pointer capability ---------------- */

const HOVER_QUERY = "(hover: hover)";

function subscribeToHover(callback: () => void) {
  const query = window.matchMedia(HOVER_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const getHoverSnapshot = () => window.matchMedia(HOVER_QUERY).matches;
const getHoverServerSnapshot = () => false;

/**
 * `(hover: hover)` as an external store, so SSR renders the touch layout and the
 * client upgrades after hydration (no mismatch). Hover-only affordances — the
 * tilt, the slide-up quick add, the float — all read this.
 */
export function useHoverCapable(): boolean {
  return useSyncExternalStore(subscribeToHover, getHoverSnapshot, getHoverServerSnapshot);
}

/** The one breakpoint the lookbook and the sticky product bar switch on. */
export const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * `matchMedia` as an external store. The server snapshot is always `false`, so
 * SSR paints the phone/tablet layout and the client upgrades after hydration —
 * the same contract as `useHoverCapable`.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (callback: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", callback);
      return () => mql.removeEventListener("change", callback);
    },
    [query],
  );
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);
  const getServerSnapshot = useCallback(() => false, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** `(min-width: 1024px)` — the breakpoint the pinned lookbook starts at. */
export function useIsDesktop(): boolean {
  return useMediaQuery(DESKTOP_QUERY);
}

/** What `useTiltOnPointer` hands back to a tilting surface. */
export type TiltOnPointer = {
  /** Springy rotateX / rotateY for the tilt wrapper. */
  rotateX: MotionValue<number>;
  rotateY: MotionValue<number>;
  /** Attach to the tilting element. */
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
  /** Attach to the same element to reset on leave. */
  onPointerLeave: () => void;
  /** Whether the tilt is live (hover-capable and motion allowed). */
  enabled: boolean;
  /** Perspective to set on the wrapper, px. */
  perspective: number;
};

/**
 * Pointer tilt shared by the product cards and the colour spotlight. Turns a
 * pointer position into a small rotateX / rotateY, smoothed by the `hoverTilt`
 * spring. Disabled on touch and under reduced motion, so it returns to rest.
 */
export function useTiltOnPointer(max: number = hoverTilt.max): TiltOnPointer {
  const hoverCapable = useHoverCapable();
  const reduced = useReducedMotion();
  const enabled = hoverCapable && !reduced;

  const rotateX = useSpring(0, hoverTilt.spring);
  const rotateY = useSpring(0, hoverTilt.spring);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!enabled) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      rotateY.set(px * max * 2);
      rotateX.set(-py * max * 2);
    },
    [enabled, max, rotateX, rotateY],
  );

  const onPointerLeave = useCallback(() => {
    rotateX.set(0);
    rotateY.set(0);
  }, [rotateX, rotateY]);

  return { rotateX, rotateY, onPointerMove, onPointerLeave, enabled, perspective: hoverTilt.perspective };
}

/* ---------------- Navbar ---------------- */

/**
 * Header shell. `hidden` is the pre-entrance state (before the intro ends),
 * `shown` is the resting state, `away` is the scroll-down retracted state.
 * Transform + opacity only, so it never triggers layout.
 */
export const navbarShell: Variants = {
  hidden: { y: "-100%", opacity: 0 },
  shown: { y: "0%", opacity: 1, transition: moveTransition },
  away: { y: "-100%", opacity: 1, transition: moveTransition },
};

/** A top-level navbar block (logo, icons cluster). */
export const navItem: Variants = {
  hidden: { opacity: 0, y: -12 },
  show: { opacity: 1, y: 0, transition: enterTransition },
};

/** The centred link cluster: staggers its own children tightly. */
export const navLinksGroup: Variants = {
  hidden: { opacity: 0, y: -12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE_OUT_EXPO, staggerChildren: STAGGER.tight },
  },
};

/* ---------------- Mobile drawer ---------------- */

/** A large drawer link: masked slide-up. Parent must clip with `overflow-hidden`. */
export const drawerItem: Variants = {
  hidden: { y: "110%" },
  show: { y: "0%", transition: { duration: DURATION.base, ease: EASE_OUT_EXPO } },
};

/* ---------------- Component-specific variants ---------------- */

/** Navbar backdrop crossfade (opacity only — never background position/size). */
export const navbarBackdrop: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: fastTransition },
};

/** Mobile drawer backdrop. */
export const drawerBackdrop: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: fastTransition },
  exit: { opacity: 0, transition: fastTransition },
};

/** Mobile drawer panel: slides in from the left. */
export const drawerPanel: Variants = {
  hidden: { x: "-100%" },
  show: { x: "0%", transition: moveTransition },
  exit: { x: "-100%", transition: moveTransition },
};

/** Intro overlay: wipes upward via clip-path. */
export const introOverlay: Variants = {
  hidden: { clipPath: "inset(0% 0% 0% 0%)" },
  show: { clipPath: "inset(0% 0% 0% 0%)" },
  exit: { clipPath: "inset(0% 0% 100% 0%)", transition: { duration: INTRO_TIMELINE.wipeDuration, ease: EASE_IN_OUT } },
};

export const introLetters = staggerContainer(STAGGER.tight, INTRO_TIMELINE.lettersDelay);

export const introLetter: Variants = {
  hidden: { y: "115%" },
  show: {
    y: "0%",
    transition: { duration: DURATION.base, ease: EASE_OUT_EXPO },
  },
};

/** Thin accent rule under the wordmark: draws left → right. */
export const introLine: Variants = {
  hidden: { scaleX: 0 },
  show: {
    scaleX: 1,
    transition: { duration: DURATION.slow, ease: EASE_OUT_EXPO, delay: INTRO_TIMELINE.lineDelay },
  },
};

export const introLineReduced: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: fastTransition },
};

/* ============================================================
   Scroll-driven timeline — DESIGN_SYSTEM.md §E
   ONE master timeline. Every layer below reads from it, and every
   transform is a keyframed `useTransform` off the same smoothed
   progress value. Nothing computes progress by hand.
   ============================================================ */

/** An easing function, as `useTransform` wants it. */
type Ease = (t: number) => number;

/** Identity — exact for the flat HOLD/BEAT segments. */
const linear: Ease = (t) => t;

/**
 * How one outfit's own slice of the pinned range is split up, as fractions of
 * that slice. Order matters: EXIT → BEAT → ENTER → WEAR → HOLD.
 */
export const PHASES = {
  exit: [0, 0.3],
  beat: [0.3, 0.34],
  enter: [0.34, 0.64],
  wear: [0.64, 0.82],
  hold: [0.82, 1],
} as const;

export type PhaseName = keyof typeof PHASES;
/** A phase's absolute `[start, end]` on the pinned track. */
export type Phase = readonly [number, number];

/** The flying tee's own numbers: angles, scales and fade windows. */
export const TEE_MOTION = {
  /** A new tee always enters from the left, tipped back by this much. */
  enterRotate: -10,
  /** …and the outgoing tee always leaves to the right at the mirrored angle. */
  exitRotate: 10,
  /** Fabric skew while the tee is in motion, deg (negated on the way in). */
  skew: 6,
  /** Entry / exit size, as a multiple of the landing scales (the flat shape). */
  flatScale: 1.25,
  /**
   * The flat shot is wider than tall, the worn shirt taller than wide, so the
   * tee squeezes into shape with **different** X and Y scales. That squeeze
   * opens at this share of ENTER and finishes on the target.
   */
  squeezeAt: 0.6,
  /** Rotation has settled to 0 by this share of ENTER. */
  rotateAt: 0.85,
  /**
   * Mid-flight lift of the tee, as a share of the model height. It travels in a
   * near-straight line at chest height; this is the whole of the arc.
   */
  arc: 0.012,
  /** Opacity ramps 0 → 1 over the first 10% of ENTER. */
  enterFade: 0.1,
  /** The tee shrinks by this factor while dissolving into the worn look. */
  wearScale: 0.97,
  /** WEAR: the look fades in underneath over the first 45% of the phase. */
  lookIn: 0.45,
  /** WEAR: the tee fades out from this share of the phase to its end. */
  wearOut: 0.35,
  /** EXIT: the old tee fades back in at the target over this share of EXIT. */
  exitIn: 0.12,
  /** EXIT: the old look fades out underneath over 10% → 35% of EXIT. */
  exitLookOut: [0.1, 0.35],
  /** EXIT: the tee holds the target until this share, then travels right. */
  exitTravelStart: 0.3,
  /** EXIT: opacity reaches 0 over the last 10% of the travel, off-screen. */
  exitFade: 0.1,
  /** Model micro-settle across each WEAR: an extra scale of ×1.012 … */
  settleScale: 1.012,
  /** …and a 3px drop, so the body feels alive without a bounce. */
  settleY: 3,
} as const;

export const SCROLL_TIMELINE = {
  /** Progress smoothing. Scroll drives the values — never React state. */
  spring: { stiffness: 60, damping: 22, mass: 0.6, restDelta: 0.0001 },
  /** Info fades out / model scales down from 90% of the pinned track. */
  exitAt: 0.9,
  /** The scroll hint is gone after this much progress. */
  hintFadeAt: 0.05,
  /** The model settles to this scale over the final hand-off. */
  exitScale: 0.96,
} as const;

/* ---------------- The master timeline ---------------- */

/** One outfit's slice of the pinned range, split into its five phases. */
export type OutfitSegment = {
  index: number;
  /** The outfit's own slice: `[i/total, (i+1)/total]`. */
  start: number;
  end: number;
  /** EXIT collapses onto `start` for outfit 0 — it has nothing to take off. */
  exit: Phase;
  beat: Phase;
  enter: Phase;
  wear: Phase;
  hold: Phase;
};

export type Timeline = {
  total: number;
  /** One outfit's width: `1 / total`. */
  segment: number;
  /** Progress at which each outfit's ENTER starts — when its UI goes live. */
  activeStart: number[];
  outfits: OutfitSegment[];
};

/**
 * The single source of truth for the pinned scroll.
 *
 * Returns, for every outfit `i`, its segment `[i/total, (i+1)/total]` split into
 * EXIT / BEAT / ENTER / WEAR / HOLD — all in absolute track progress. Every layer
 * track is derived from this, so the whole hero stays in sync by construction.
 */
export function buildTimeline(total: number): Timeline {
  const segment = 1 / total;
  const activeStart: number[] = [];

  const outfits = Array.from({ length: total }, (_, index): OutfitSegment => {
    const start = index * segment;
    const at = (fraction: number) => start + fraction * segment;
    activeStart.push(at(PHASES.enter[0]));

    return {
      index,
      start,
      end: start + segment,
      // Outfit 0 has nothing to take off, so its EXIT has zero width.
      exit:
        index === 0
          ? ([start, start] as const)
          : ([at(PHASES.exit[0]), at(PHASES.exit[1])] as const),
      beat: [at(PHASES.beat[0]), at(PHASES.beat[1])] as const,
      enter: [at(PHASES.enter[0]), at(PHASES.enter[1])] as const,
      wear: [at(PHASES.wear[0]), at(PHASES.wear[1])] as const,
      hold: [at(PHASES.hold[0]), at(PHASES.hold[1])] as const,
    };
  });

  return { total, segment, activeStart, outfits };
}

/**
 * The outfit whose ENTER has begun — the one the info panel, step rail and
 * background word should be showing. Switching here (not at EXIT) means the text
 * matches the tee that is arriving.
 */
export function activeIndexAt(timeline: Timeline, progress: number): number {
  const next = Math.floor(progress * timeline.total - PHASES.enter[0]);
  return Math.min(timeline.total - 1, Math.max(0, next));
}

/** Which phase a given progress sits in. Only the `?debug=1` HUD uses this. */
export function phaseAt(timeline: Timeline, progress: number): { index: number; phase: PhaseName } {
  const index = Math.min(timeline.total - 1, Math.max(0, Math.floor(progress * timeline.total)));
  const segment = timeline.outfits[index];
  const order: PhaseName[] = ["exit", "beat", "enter", "wear", "hold"];

  for (const name of order) {
    const [, end] = segment[name];
    if (progress < end || name === "hold") return { index, phase: name };
  }

  return { index, phase: "hold" };
}

/* ---------------- Keyframed tracks ---------------- */

/** One waypoint. `ease` shapes the segment that *starts* here. */
type Keyframe = { t: number; v: number; ease?: Ease };

/** Parallel arrays, shaped exactly the way `useTransform` wants them. */
export type Track = { input: number[]; output: number[]; ease: Ease[] };

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * Collapse waypoints into `useTransform`'s parallel arrays.
 *
 * Always leaves at least two stops. A repeated timestamp replaces the earlier
 * value (and takes over its easing), and the final waypoint's easing is dropped
 * because it opens no segment.
 */
function track(keyframes: Keyframe[]): Track {
  const sorted = [...keyframes].sort((a, b) => a.t - b.t);
  const input: number[] = [];
  const output: number[] = [];
  const ease: Ease[] = [];

  for (const frame of sorted) {
    const t = clamp01(frame.t);
    const last = input.length - 1;

    if (last >= 0 && Math.abs(input[last] - t) < 1e-6) {
      output[last] = frame.v;
      ease[last] = frame.ease ?? linear;
    } else {
      input.push(t);
      output.push(frame.v);
      ease.push(frame.ease ?? linear);
    }
  }

  if (input.length === 1) {
    if (input[0] === 0) {
      input.push(1);
      output.push(output[0]);
      ease.push(linear);
    } else {
      input.unshift(0);
      output.unshift(output[0]);
      ease.unshift(linear);
    }
  }

  ease.length = input.length - 1;
  return { input, output, ease };
}

/** Info block: fades away over the final 10% so the next section slides up. */
export const INFO_EXIT_OPACITY = track([
  { t: 0, v: 1 },
  { t: SCROLL_TIMELINE.exitAt, v: 1 },
  { t: 1, v: 0 },
]);

/** Model: a small settle into the hand-off. */
export const MODEL_EXIT_SCALE = track([
  { t: 0, v: 1 },
  { t: SCROLL_TIMELINE.exitAt, v: 1 },
  { t: 1, v: SCROLL_TIMELINE.exitScale },
]);

/** Scroll hint: gone after the first scroll. */
export const HINT_OPACITY = track([
  { t: 0, v: 1 },
  { t: SCROLL_TIMELINE.hintFadeAt, v: 0 },
  { t: 1, v: 0 },
]);

/* ---------------- Per-layer tracks ---------------- */

/**
 * Alpha of one worn-look render.
 *
 * Rises during its own WEAR — **underneath** the tee, which is still at full
 * opacity — and falls during the NEXT outfit's EXIT, once the outgoing tee has
 * faded back in on top. The two layers therefore always overlap, so the man is
 * never left without a shirt for a single frame.
 */
export function lookOpacityTrack(timeline: Timeline, index: number): Track {
  const [wearStart, wearEnd] = timeline.outfits[index].wear;
  const lookIn = wearStart + TEE_MOTION.lookIn * (wearEnd - wearStart);

  const frames: Keyframe[] = [
    { t: 0, v: 0 },
    { t: wearStart, v: 0, ease: easeInOut },
    { t: lookIn, v: 1 },
  ];

  const next = timeline.outfits[index + 1];
  if (next) {
    const [exitStart, exitEnd] = next.exit;
    const span = exitEnd - exitStart;
    frames.push(
      { t: exitStart, v: 1 },
      { t: exitStart + TEE_MOTION.exitLookOut[0] * span, v: 1, ease: easeInOut },
      { t: exitStart + TEE_MOTION.exitLookOut[1] * span, v: 0 },
      { t: 1, v: 0 },
    );
  } else {
    // Nothing replaces the last look, so it stays dressed as the pin releases.
    frames.push({ t: 1, v: 1 });
  }

  return track(frames);
}

/**
 * Model micro-settle: `rest → peak → rest` inside every WEAR, `rest` everywhere
 * else. Built twice — once for the stack's scale, once for its 3px drop — so the
 * body answers the hand-off without a bounce (DESIGN_SYSTEM.md §E).
 */
export function modelSettleTrack(timeline: Timeline, rest: number, peak: number): Track {
  const frames: Keyframe[] = [{ t: 0, v: rest }];

  for (const segment of timeline.outfits) {
    const [start, end] = segment.wear;
    frames.push(
      { t: start, v: rest, ease: easeInOut },
      { t: (start + end) / 2, v: peak, ease: easeInOut },
      { t: end, v: rest },
    );
  }

  frames.push({ t: 1, v: rest });
  return track(frames);
}

/** Half-width of the background word's crossfade, in track progress. */
const WORD_FADE = 0.02;

/** Background word alpha — it swaps exactly when the info panel does. */
export function wordOpacityTrack(timeline: Timeline, index: number): Track {
  const start = timeline.activeStart[index];
  const next = timeline.activeStart[index + 1] ?? 1;

  const frames: Keyframe[] =
    index === 0
      ? [{ t: 0, v: 1 }]
      : [
          { t: 0, v: 0 },
          { t: Math.max(0, start - WORD_FADE), v: 0 },
        ];

  frames.push({ t: start, v: 1 }, { t: next, v: 1 });

  if (index === timeline.total - 1) {
    frames.push({ t: 1, v: 1 });
  } else {
    frames.push({ t: Math.min(1, next + WORD_FADE), v: 0 }, { t: 1, v: 0 });
  }

  return track(frames);
}

/** Background word parallax: drifts against the tee. `distance` is px. */
export function wordXTrack(timeline: Timeline, index: number, distance: number): Track {
  const start = timeline.activeStart[index];
  const next = timeline.activeStart[index + 1] ?? 1;

  return track([
    { t: 0, v: distance },
    { t: start, v: distance },
    { t: next, v: -distance },
    { t: 1, v: -distance },
  ]);
}

/** Step-rail fill: 0 → 1 between the first and last ENTER, then held full. */
export function stepTrack(timeline: Timeline): Track {
  const first = timeline.activeStart[0];
  const last = timeline.activeStart[timeline.total - 1];

  return track([
    { t: 0, v: 0 },
    { t: first, v: 0 },
    { t: last, v: 1 },
    { t: 1, v: 1 },
  ]);
}

/* ---------------- The flying tee ---------------- */

/**
 * Everything the tee's geometry needs, already in px. Built by the caller from a
 * `ResizeObserver` on the model frame plus the measured shirt box in
 * `lib/shirt-targets.json` — the tracks themselves never see a `vw` or a `%`.
 */
export type TeeGeometry = {
  /** Model frame height, px — the flight arc is expressed against it. */
  modelHeight: number;
  /** Landing centre, px, relative to the model's centre. */
  landX: number;
  landY: number;
  /**
   * Landing scale **per axis**. The flat shot is wider than tall and the worn
   * shirt taller than wide, so squeezing them with one number cannot land: the
   * two axes need their own ratio.
   */
  landScaleX: number;
  landScaleY: number;
  /** How far past the viewport edge the tee starts and leaves, px. */
  offscreen: number;
};

export type TeeTracks = {
  opacity: Track;
  x: Track;
  y: Track;
  rotate: Track;
  skewX: Track;
  scaleX: Track;
  scaleY: Track;
};

/**
 * The full flight for one tee, across the whole pinned track:
 *
 *  - ENTER (its own segment): off-screen left → the measured shirt box, in a
 *    near-straight line at chest height, squeezing into the worn shape.
 *  - WEAR  (its own segment): holds the target at full opacity while the worn
 *    look fades in underneath, then dissolves into it.
 *  - EXIT  (the NEXT segment): fades back in **on top of** the worn shirt, the
 *    look drops away underneath, then it travels off to the RIGHT.
 *
 * The last tee has no EXIT — nothing replaces it — so it simply stays invisible.
 */
export function buildTeeTracks(
  timeline: Timeline,
  index: number,
  geometry: TeeGeometry,
): TeeTracks {
  const { enter, wear } = timeline.outfits[index];
  const next = timeline.outfits[index + 1];

  const enterSpan = enter[1] - enter[0];
  const wearSpan = wear[1] - wear[0];

  const flatX = geometry.landScaleX * TEE_MOTION.flatScale;
  const flatY = geometry.landScaleY * TEE_MOTION.flatScale;
  const startX = -geometry.offscreen;
  const endX = geometry.offscreen;

  const enterMid = enter[0] + 0.5 * enterSpan;
  const enterFaded = enter[0] + TEE_MOTION.enterFade * enterSpan;
  const squeezeAt = enter[0] + TEE_MOTION.squeezeAt * enterSpan;
  const rotateAt = enter[0] + TEE_MOTION.rotateAt * enterSpan;
  const wearOutAt = wear[0] + TEE_MOTION.wearOut * wearSpan;
  const arcTop = geometry.landY - TEE_MOTION.arc * geometry.modelHeight;

  const opacity: Keyframe[] = [
    { t: 0, v: 0 },
    { t: enter[0], v: 0, ease: easeInOut },
    { t: enterFaded, v: 1 },
    { t: wear[0], v: 1 },
    { t: wearOutAt, v: 1, ease: easeInOut },
    { t: wear[1], v: 0 },
  ];

  const x: Keyframe[] = [
    { t: 0, v: startX },
    { t: enter[0], v: startX, ease: easeOutExpo },
    { t: enter[1], v: geometry.landX },
    { t: wear[1], v: geometry.landX },
  ];

  /** Flat at chest height, with the whole of the arc in the middle of ENTER. */
  const y: Keyframe[] = [
    { t: 0, v: geometry.landY },
    { t: enter[0], v: geometry.landY, ease: easeInOut },
    { t: enterMid, v: arcTop, ease: easeInOut },
    { t: enter[1], v: geometry.landY },
    { t: 1, v: geometry.landY },
  ];

  const rotate: Keyframe[] = [
    { t: 0, v: TEE_MOTION.enterRotate },
    { t: enter[0], v: TEE_MOTION.enterRotate, ease: easeOutExpo },
    { t: rotateAt, v: 0 },
    { t: wear[1], v: 0 },
  ];

  const skewX: Keyframe[] = [
    { t: 0, v: -TEE_MOTION.skew },
    { t: enter[0], v: -TEE_MOTION.skew, ease: easeOutExpo },
    { t: enter[1], v: 0 },
    { t: wear[1], v: 0 },
  ];

  // The squeeze opens late: flat while the tee crosses the frame, then reshaped
  // onto the shirt as it is pulled on.
  const scaleX: Keyframe[] = [
    { t: 0, v: flatX },
    { t: enter[0], v: flatX },
    { t: squeezeAt, v: flatX, ease: easeInOut },
    { t: enter[1], v: geometry.landScaleX },
    { t: wearOutAt, v: geometry.landScaleX, ease: easeInOut },
    { t: wear[1], v: geometry.landScaleX * TEE_MOTION.wearScale },
  ];

  const scaleY: Keyframe[] = [
    { t: 0, v: flatY },
    { t: enter[0], v: flatY },
    { t: squeezeAt, v: flatY, ease: easeInOut },
    { t: enter[1], v: geometry.landScaleY },
    { t: wearOutAt, v: geometry.landScaleY, ease: easeInOut },
    { t: wear[1], v: geometry.landScaleY * TEE_MOTION.wearScale },
  ];

  if (next) {
    const [exitStart, exitEnd] = next.exit;
    const span = exitEnd - exitStart;
    const exitIn = exitStart + TEE_MOTION.exitIn * span;
    const travelStart = exitStart + TEE_MOTION.exitTravelStart * span;
    const travelFade = travelStart + (1 - TEE_MOTION.exitFade) * (exitEnd - travelStart);

    opacity.push(
      { t: exitStart, v: 0 },
      { t: exitIn, v: 1 },
      { t: travelFade, v: 1, ease: easeInOut },
      { t: exitEnd, v: 0 },
      { t: 1, v: 0 },
    );
    // Held on the target while the shirt is swapped, then a long, gentle slide.
    x.push(
      { t: exitStart, v: geometry.landX },
      { t: travelStart, v: geometry.landX, ease: easeInOut },
      { t: exitEnd, v: endX },
      { t: 1, v: endX },
    );
    rotate.push(
      { t: exitStart, v: 0, ease: easeInOut },
      { t: travelStart, v: 0 },
      { t: exitEnd, v: TEE_MOTION.exitRotate },
      { t: 1, v: TEE_MOTION.exitRotate },
    );
    skewX.push(
      { t: exitStart, v: 0, ease: easeInOut },
      { t: travelStart, v: 0 },
      { t: exitEnd, v: TEE_MOTION.skew },
      { t: 1, v: TEE_MOTION.skew },
    );
    scaleX.push(
      { t: exitStart, v: geometry.landScaleX, ease: easeInOut },
      { t: travelStart, v: geometry.landScaleX },
      { t: exitEnd, v: flatX },
      { t: 1, v: flatX },
    );
    scaleY.push(
      { t: exitStart, v: geometry.landScaleY, ease: easeInOut },
      { t: travelStart, v: geometry.landScaleY },
      { t: exitEnd, v: flatY },
      { t: 1, v: flatY },
    );
  } else {
    opacity.push({ t: 1, v: 0 });
  }

  return {
    opacity: track(opacity),
    x: track(x),
    y: track(y),
    rotate: track(rotate),
    skewX: track(skewX),
    scaleX: track(scaleX),
    scaleY: track(scaleY),
  };
}

/* ---------------- Scroll hooks ---------------- */

/**
 * Resolve one keyframed track into a `MotionValue`. The only place scroll
 * progress becomes a visual value.
 */
export function useTrack(progress: MotionValue<number>, value: Track): MotionValue<number> {
  return useTransform(progress, value.input, value.output, { ease: value.ease });
}

export type TeeMotion = {
  opacity: MotionValue<number>;
  x: MotionValue<number>;
  y: MotionValue<number>;
  rotate: MotionValue<number>;
  skewX: MotionValue<number>;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
};

/** Every transform value for one flying tee. */
export function useTeeMotion(progress: MotionValue<number>, tracks: TeeTracks): TeeMotion {
  return {
    opacity: useTrack(progress, tracks.opacity),
    x: useTrack(progress, tracks.x),
    y: useTrack(progress, tracks.y),
    rotate: useTrack(progress, tracks.rotate),
    skewX: useTrack(progress, tracks.skewX),
    scaleX: useTrack(progress, tracks.scaleX),
    scaleY: useTrack(progress, tracks.scaleY),
  };
}
