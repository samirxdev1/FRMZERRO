"use client";

import { motion, type MotionValue } from "framer-motion";
import Image from "next/image";
import { MODEL_CANVAS, type Outfit } from "@/lib/outfits";
import { useTrack, type Track } from "@/lib/motion";

type LookLayerProps = {
  outfit: Outfit;
  /** Pre-computed alpha track — see `lookOpacityTrack` in lib/motion.ts. */
  track: Track;
  progress: MotionValue<number>;
  /** Stacking order. Later looks sit on top, so a hand-off never shows a gap. */
  zIndex: number;
  /** Only the active look carries alt text; the rest are hidden from AT. */
  active: boolean;
  preload?: boolean;
  /** Must describe how the caller lays the frame out. */
  sizes: string;
};

/**
 * One "man wearing it" render over the shared model canvas.
 *
 * The asset is transparent everywhere except the body, and every render uses the
 * same canvas, so a plain opacity crossfade between looks is seamless — no
 * positioning, no masking.
 */
export default function LookLayer({
  outfit,
  track,
  progress,
  zIndex,
  active,
  preload = false,
  sizes,
}: LookLayerProps) {
  const opacity = useTrack(progress, track);

  return (
    <motion.div
      aria-hidden={!active}
      style={{ opacity, zIndex }}
      className="pointer-events-none absolute inset-0"
    >
      <Image
        src={outfit.look}
        alt={active ? `Model wearing the ${outfit.colorName} ${outfit.name}` : ""}
        width={MODEL_CANVAS.width}
        height={MODEL_CANVAS.height}
        sizes={sizes}
        preload={preload}
        className="h-full w-full object-contain"
      />
    </motion.div>
  );
}
