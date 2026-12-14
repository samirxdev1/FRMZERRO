"use client";

import { motion, type MotionValue } from "framer-motion";
import Image from "next/image";
import { useMemo } from "react";
import { TEE_CANVAS, type Outfit } from "@/lib/outfits";
import { buildTeeTracks, useTeeMotion, type TeeGeometry, type Timeline } from "@/lib/motion";

type FlyingTeeProps = {
  outfit: Outfit;
  index: number;
  timeline: Timeline;
  progress: MotionValue<number>;
  /** Landing box + fly distances, already in px relative to the model frame. */
  geometry: TeeGeometry;
  /** Stacking order — always above the model and above every worn look. */
  zIndex: number;
  /** Load eagerly so the opening frame never pops. */
  preload?: boolean;
};

/**
 * One flat tee.
 *
 * The element is laid out at the trimmed shot's own pixel size and then scaled
 * on each axis independently, so `landScaleX`/`landScaleY` read directly as
 * "render the garment at 1100px × 959px" and the two axes can differ — which is
 * what lets a flat, wider-than-tall tee land exactly on a taller-than-wide worn
 * shirt. Every value comes from the shared timeline: off-screen left → the
 * measured shirt box on ENTER, dissolved under the worn look on WEAR, and back
 * on top of it for a long slide off to the right on EXIT (the next segment's) —
 * the same motion played backwards when the user scrolls up.
 *
 * The component is always mounted; visibility is opacity only, so scrolling can
 * never leave a stuck layer behind.
 */
export default function FlyingTee({
  outfit,
  index,
  timeline,
  progress,
  geometry,
  zIndex,
  preload = false,
}: FlyingTeeProps) {
  const tracks = useMemo(
    () => buildTeeTracks(timeline, index, geometry),
    [timeline, index, geometry],
  );
  const { opacity, x, y, rotate, skewX, scaleX, scaleY } = useTeeMotion(progress, tracks);

  return (
    <motion.div
      aria-hidden="true"
      style={{
        opacity,
        x,
        y,
        rotate,
        skewX,
        scaleX,
        scaleY,
        zIndex,
        left: "50%",
        top: "50%",
        width: TEE_CANVAS.width,
        height: TEE_CANVAS.height,
        marginLeft: -TEE_CANVAS.width / 2,
        marginTop: -TEE_CANVAS.height / 2,
        transformOrigin: "50% 50%",
        willChange: "transform, opacity",
      }}
      className="pointer-events-none absolute"
    >
      <Image
        src={outfit.tee}
        alt=""
        width={TEE_CANVAS.width}
        height={TEE_CANVAS.height}
        sizes="(min-width: 1024px) 60vw, 90vw"
        preload={preload}
        className="h-full w-full object-contain"
      />
    </motion.div>
  );
}
