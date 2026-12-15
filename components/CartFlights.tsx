"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { createPortal } from "react-dom";
import { useCartStore, type Flight } from "@/lib/cart";
import { EASE_IN_OUT } from "@/lib/motion";
import { TEE_IMAGE } from "@/lib/products";

/* ============================================================
   CartFlights — a portal that renders one fixed-position clone per in-flight
   add, each animating from its source image rect to the navbar cart icon.
   Rulebook: DESIGN_SYSTEM.md §E (ADD_TO_CART).

   The clone holds the pick-up pose for `flight.delay`, then arcs: `x` runs
   source → icon, `y` rises by `arc` at 40% before dropping onto the icon,
   `scale` shrinks to the icon, `rotate` swings -4° → -14° → -6° and `opacity`
   holds until `fadeAt`. A soft ellipse shadow shrinks and fades with it.

   Lives outside the layout tree so a flight is never clipped or stacked wrong;
   several flights can run at once, and each removes itself on completion.
   ============================================================ */

function FlyingClone({ flight, onDone }: { flight: Flight; onDone: (id: string) => void }) {
  const { from, to } = flight;

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scaleTo = to.width / from.width;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[120]"
      style={{ width: from.width, height: from.height }}
      initial={{ x: from.left, y: from.top, scale: flight.pickupScale, rotate: flight.rotateFrom }}
      animate={{
        x: [from.left, from.left + dx],
        // Rise, then fall into the cart — the arc of a real throw.
        y: [from.top, from.top - flight.arc, from.top + dy],
        scale: scaleTo,
        rotate: [flight.rotateFrom, flight.rotateMid, flight.rotateEnd],
        opacity: [1, 1, 0],
      }}
      transition={{
        duration: flight.duration,
        delay: flight.delay,
        ease: EASE_IN_OUT,
        y: { times: [0, 0.4, 1] },
        rotate: { times: [0, 0.6, 1] },
        opacity: { times: [0, flight.fadeAt, 1] },
      }}
      onAnimationComplete={() => onDone(flight.id)}
    >
      {/* Soft ellipse shadow — scaleX + opacity only. */}
      <motion.span
        aria-hidden="true"
        className="absolute bottom-[4%] left-[23%] right-[23%] h-2.5 rounded-[50%] bg-ink/25 blur-md"
        initial={{ opacity: 0.4, scaleX: 1 }}
        animate={{ opacity: 0, scaleX: 0.5 }}
        transition={{ duration: flight.duration, delay: flight.delay, ease: EASE_IN_OUT }}
      />

      <Image
        src={flight.image}
        alt=""
        width={TEE_IMAGE.width}
        height={TEE_IMAGE.height}
        sizes="25vw"
        className="relative h-full w-full object-contain"
      />
    </motion.div>
  );
}

export default function CartFlights() {
  const flights = useCartStore((state) => state.flights);
  const completeFlight = useCartStore((state) => state.completeFlight);

  // Flights only ever start from a user gesture, so an empty list means there
  // is nothing to portal — and nothing to render on the server either.
  if (flights.length === 0) return null;

  return createPortal(
    <>
      {flights.map((flight) => (
        <FlyingClone key={flight.id} flight={flight} onDone={completeFlight} />
      ))}
    </>,
    document.body,
  );
}
