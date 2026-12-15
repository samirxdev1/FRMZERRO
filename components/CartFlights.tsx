"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { createPortal } from "react-dom";
import { useCartStore, type Flight } from "@/lib/cart";
import { EASE_IN_OUT, flyToCart } from "@/lib/motion";
import { TEE_IMAGE } from "@/lib/products";

/* ============================================================
   CartFlights — a portal that renders one fixed-position clone per in-flight
   add, each animating from its source image rect to the navbar cart icon.
   Rulebook: DESIGN_SYSTEM.md §E (flyToCart).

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
      initial={{ x: from.left, y: from.top, scale: 1, rotate: 0, opacity: 1 }}
      animate={{
        x: [from.left, from.left + dx],
        // Rise slightly, then fall into the cart — the arc of a real throw.
        y: [from.top, from.top - flyToCart.lift, from.top + dy],
        scale: scaleTo,
        rotate: flyToCart.rotate,
        opacity: [1, 1, 0],
      }}
      transition={{
        duration: flyToCart.duration,
        ease: EASE_IN_OUT,
        y: { times: [...flyToCart.liftTimes] },
        opacity: { times: [0, flyToCart.fadeAt, 1] },
      }}
      onAnimationComplete={() => onDone(flight.id)}
    >
      <Image
        src={flight.image}
        alt=""
        width={TEE_IMAGE.width}
        height={TEE_IMAGE.height}
        sizes="25vw"
        className="h-full w-full object-contain"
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
