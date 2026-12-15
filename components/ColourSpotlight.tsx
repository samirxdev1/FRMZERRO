"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { AddToCartLabel } from "@/components/ui/AddToCartLabel";
import { Button } from "@/components/ui/Button";
import { Price } from "@/components/ui/Price";
import { SizeSelector } from "@/components/ui/SizeSelector";
import { Swatch } from "@/components/ui/Swatch";
import { COLOUR_SPOTLIGHT_COPY } from "@/lib/content";
import {
  DURATION,
  EASE_OUT_EXPO,
  SPOTLIGHT,
  STAGGER,
  cardContainer,
  maskUp,
  revealItem,
  rowEnter,
  spotlightFade,
  spotlightTee,
  spotlightWord,
  useTiltOnPointer,
} from "@/lib/motion";
import { SPOTLIGHT_COLOURS, SPOTLIGHT_TEE } from "@/lib/products";
import { useAddToCart } from "@/lib/use-add-to-cart";

/* ============================================================
   ColourSpotlight — one tee, four colourways, on a dark stage.
   Rulebook: DESIGN_SYSTEM.md §B / §C / §D / §E (spotlight tokens).

   Desktop is a 12-column split: a 7-column `--ink-raised` stage with the
   outlined colour name behind the tee, and a 5-column detail column. Tablet and
   phone stack the stage (4:5) above the details.

   The colour change reuses the hero's direction rule — the new tee enters from
   the left and the previous one leaves to the right, mirrored when the user
   picks an earlier colour. Every value comes from `SPOTLIGHT` in lib/motion.ts.
   ============================================================ */

const VIEWPORT = { once: true, margin: "-80px" } as const;
const STAGE_SIZES = "(min-width: 1024px) 58vw, 100vw";

/** Scroll-linked bands, widened to `number[]` so `useTransform` keeps a number output. */
const ROTATE_BAND: number[] = [SPOTLIGHT.rotate.from, SPOTLIGHT.rotate.to];
const DRIFT_BAND: number[] = [SPOTLIGHT.drift, -SPOTLIGHT.drift];

export default function ColourSpotlight() {
  const reduced = useReducedMotion();
  const { status, busy, sizeError, shakeKey, add, clearSizeError } = useAddToCart();

  const [index, setIndex] = useState(0);
  // 1 = moving forward through the list, -1 = moving back. Drives the wipe.
  const [dir, setDir] = useState(1);
  const [size, setSize] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  // Holds the *newest* tee — the exiting one never overwrites it on unmount.
  const teeRef = useRef<HTMLDivElement | null>(null);
  const setTee = useCallback((el: HTMLDivElement | null) => {
    if (el) teeRef.current = el;
  }, []);

  const colour = SPOTLIGHT_COLOURS[index];

  /* Warm the browser cache for all four colourways, so switching never shows an
     empty frame while the next tee decodes. */
  useEffect(() => {
    for (const option of SPOTLIGHT_COLOURS) {
      const image = new window.Image();
      image.src = option.image;
    }
  }, []);

  /* Scroll-linked life: -4deg → 4deg and ±24px, smoothed. */
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start end", "end start"],
  });
  const rotateRaw = useTransform(scrollYProgress, [0, 1], ROTATE_BAND, { clamp: true });
  const driftRaw = useTransform(scrollYProgress, [0, 1], DRIFT_BAND, { clamp: true });
  const rotate = useSpring(rotateRaw, SPOTLIGHT.spring);
  const drift = useSpring(driftRaw, SPOTLIGHT.spring);

  /* Same pointer tilt as the product cards — hover-capable, non-reduced only. */
  const tilt = useTiltOnPointer();

  const pickColour = (next: number) => {
    if (next === index) return;
    setDir(next > index ? 1 : -1);
    setIndex(next);
  };

  const pickSize = (next: string) => {
    setSize(next);
    clearSizeError();
  };

  const handleAdd = () => {
    add({ productId: colour.id, size, source: teeRef.current });
  };

  const teeMotion = reduced ? spotlightFade : spotlightTee;

  return (
    <section id="colour-spotlight" className="bg-ink py-16 text-paper lg:py-24">
      <div className="mx-auto w-full max-w-content px-4 md:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* ---------------- Stage (7 cols) ---------------- */}
          <div
            ref={stageRef}
            className="relative isolate aspect-[4/5] w-full min-w-0 max-w-[640px] overflow-hidden rounded-media bg-ink-raised lg:col-span-7 lg:max-w-none"
          >
            {/* Huge outlined colour name, behind the tee — inside the clipped
                stage, so `nowrap` can never widen the page. */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <AnimatePresence mode="sync" custom={dir} initial={false}>
                <motion.span
                  key={colour.id}
                  custom={dir}
                  variants={reduced ? spotlightFade : spotlightWord}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="word-outline absolute select-none whitespace-nowrap text-center text-[clamp(4rem,22vw,18rem)] font-bold uppercase leading-none opacity-25"
                  aria-hidden="true"
                >
                  {colour.colorName}
                </motion.span>
              </AnimatePresence>
            </div>

            {/* Outer wrapper: pointer tilt. */}
            <motion.div
              onPointerMove={tilt.onPointerMove}
              onPointerLeave={tilt.onPointerLeave}
              style={{
                rotateX: tilt.rotateX,
                rotateY: tilt.rotateY,
                transformPerspective: tilt.perspective,
                transformStyle: "preserve-3d",
              }}
              className="absolute inset-0"
            >
              {/* Inner wrapper: scroll-linked rotate + drift — kept separate
                  from the AnimatePresence child so the two never fight. */}
              <motion.div
                style={{ rotate: reduced ? 0 : rotate, y: reduced ? 0 : drift }}
                className="absolute inset-0"
              >
                <AnimatePresence mode="sync" custom={dir} initial={false}>
                  <motion.div
                    key={colour.id}
                    custom={dir}
                    variants={teeMotion}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    className="absolute inset-0"
                  >
                    <div ref={setTee} className="absolute inset-0">
                      <Image
                        src={colour.image}
                        alt={`${colour.colorName} ${SPOTLIGHT_TEE.name}`}
                        fill
                        priority
                        sizes={STAGE_SIZES}
                        className="object-contain p-[10%]"
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </motion.div>

            {/* Soft floor shadow, under the tee. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[8%] left-1/2 h-4 w-[42%] -translate-x-1/2 rounded-[50%] bg-ink opacity-60 blur-xl"
            />
          </div>

          {/* ---------------- Details (5 cols) ---------------- */}
          <motion.div
            variants={reduced ? undefined : cardContainer}
            initial={reduced ? undefined : "hidden"}
            whileInView={reduced ? undefined : "show"}
            viewport={VIEWPORT}
            className="col-span-1 min-w-0 lg:col-span-5 lg:sticky lg:top-24"
          >
            <span className="block overflow-hidden pb-[0.08em]">
              <motion.span
                variants={revealItem(reduced, maskUp)}
                className="block text-nav font-medium uppercase tracking-nav text-paper/70"
              >
                {COLOUR_SPOTLIGHT_COPY.eyebrow}
              </motion.span>
            </span>

            <span className="mt-3 block overflow-hidden pb-[0.08em]">
              <motion.h2 variants={revealItem(reduced, maskUp)} className="block text-h2 font-medium">
                {COLOUR_SPOTLIGHT_COPY.heading}
              </motion.h2>
            </span>

            <motion.div variants={revealItem(reduced, rowEnter)} className="mt-6">
              <h3 className="text-h3 font-medium">{SPOTLIGHT_TEE.name}</h3>
              <div className="mt-2">
                <Price value={SPOTLIGHT_TEE.price} />
              </div>
              <p className="mt-3 text-body text-paper/70">{COLOUR_SPOTLIGHT_COPY.intro}</p>
            </motion.div>

            {/* Colour */}
            <motion.div variants={revealItem(reduced, rowEnter)} className="mt-8">
              <span className="text-nav font-medium uppercase tracking-nav text-paper/70">
                {COLOUR_SPOTLIGHT_COPY.colourLabel}
              </span>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label={COLOUR_SPOTLIGHT_COPY.colourLabel}
                  className="flex flex-wrap items-center gap-2"
                >
                  {SPOTLIGHT_COLOURS.map((option, optionIndex) => (
                    <Swatch
                      key={option.id}
                      colorHex={option.colorHex}
                      colorName={option.colorName}
                      selected={optionIndex === index}
                      onClick={() => pickColour(optionIndex)}
                      indicatorId="spotlight-colour-ring"
                      surface="dark"
                    />
                  ))}
                </div>
                <span className="text-small text-paper/70">{colour.colorName}</span>
              </div>
            </motion.div>

            {/* Size */}
            <motion.div variants={revealItem(reduced, rowEnter)} className="mt-8">
              <SizeSelector
                sizes={[...SPOTLIGHT_TEE.sizes]}
                value={size}
                onChange={pickSize}
                label={COLOUR_SPOTLIGHT_COPY.sizeLabel}
                name="spotlight-size"
                error={sizeError}
                shakeKey={shakeKey}
                surface="dark"
              />
            </motion.div>

            <motion.div variants={revealItem(reduced, rowEnter)} className="mt-6">
              <Button
                variant="primary"
                surface="dark"
                fullWidth
                onClick={handleAdd}
                aria-disabled={busy}
                className="h-12 lg:h-11"
              >
                <AddToCartLabel status={status} tone="ink" />
              </Button>
            </motion.div>

            {/* Spec list — 1px hairlines drawn with `scaleX`. */}
            <ul className="mt-10">
              {COLOUR_SPOTLIGHT_COPY.spec.map((item, specIndex) => (
                <li key={item.title} className="pt-4">
                  <motion.span
                    aria-hidden="true"
                    className="block h-px origin-left bg-paper/15"
                    initial={reduced ? undefined : { scaleX: 0 }}
                    whileInView={reduced ? undefined : { scaleX: 1 }}
                    viewport={VIEWPORT}
                    transition={{
                      duration: DURATION.base,
                      ease: EASE_OUT_EXPO,
                      delay: specIndex * STAGGER.tight,
                    }}
                  />
                  <h3 className="mt-4 text-nav font-medium uppercase tracking-nav text-paper/70">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-small text-paper/70">{item.line}</p>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
