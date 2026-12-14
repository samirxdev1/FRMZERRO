import Image from "next/image";
import Link from "next/link";
import { MODEL_CANVAS, OUTFITS, formatPrice } from "@/lib/outfits";

/** Every render shares the model canvas, so the frame is the canvas ratio. */
const MODEL_ASPECT = `${MODEL_CANVAS.width} / ${MODEL_CANVAS.height}`;
const CARD_SIZES = "(min-width: 1024px) 22vw, (min-width: 640px) 44vw, 88vw";

/**
 * The hand-off section. The pinned hero un-sticks directly above it, so the
 * white surface slides up over the model and proves the transition is seamless.
 */
export default function ShopTheLook() {
  return (
    <section className="bg-paper py-20 text-ink lg:py-28">
      <div className="mx-auto max-w-content px-4 md:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-h2 uppercase lg:text-h1">Shop the Look</h2>

          <Link
            href="/collections/oversized"
            className="inline-flex min-h-11 items-center text-nav font-medium uppercase text-muted underline-offset-4 hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            View all T-Shirts
          </Link>
        </div>

        <ul className="mt-10 grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-8">
          {OUTFITS.map((outfit) => (
            <li key={outfit.id}>
              <Link
                href={outfit.href}
                className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
              >
                <div className="overflow-hidden rounded-media border border-line bg-ink">
                  <div
                    className="relative w-full transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover:scale-[1.02] motion-reduce:transition-none"
                    style={{ aspectRatio: MODEL_ASPECT }}
                  >
                    <Image
                      src={outfit.look}
                      alt={`Model wearing the ${outfit.colorName} ${outfit.name}`}
                      fill
                      sizes={CARD_SIZES}
                      className="object-contain"
                    />
                  </div>
                </div>

                <p className="mt-4 text-nav font-medium uppercase text-muted">
                  {outfit.category}
                </p>
                <h3 className="mt-1 text-h3 uppercase">{outfit.name}</h3>
                <p className="mt-1 text-small font-medium">{formatPrice(outfit.price)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
