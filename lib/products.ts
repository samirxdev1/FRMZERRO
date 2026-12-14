/* ============================================================
   Featured products — the data source for the grid after the pin.
   Rulebook: DESIGN_SYSTEM.md §H

   Images point at the optimised FLAT tee shots produced by
   `node scripts/optimize-assets.mjs` — never the 4000×4000 originals and never
   the model renders. `TEE_IMAGE` is their shared trimmed size (see
   /public/model/README.md).
   ============================================================ */

export type Product = {
  id: string;
  /** Realistic streetwear name — never lorem ipsum. */
  name: string;
  category: string;
  /** Price in INR. Render it through `formatPrice`, never by hand. */
  price: number;
  /** Optional "was" price — renders struck through next to a Sale badge. */
  compareAt?: number;
  badge?: "New" | "Sale" | "Few left";
  colorName: string;
  /** Product colour for the swatch only — never UI chrome (DESIGN_SYSTEM.md §B). */
  colorHex: string;
  /** Flat tee product shot, trimmed to `TEE_IMAGE`. */
  image: string;
  href: string;
};

/**
 * Every flat tee is trimmed and resized to this canvas, so `next/image` can be
 * given an exact intrinsic size and never guesses the aspect ratio.
 */
export const TEE_IMAGE = { width: 1100, height: 959 } as const;

export const PRODUCTS: Product[] = [
  {
    id: "still-going-tee",
    name: "Still Going Tee",
    category: "Oversized T-Shirt",
    price: 1899,
    badge: "New",
    colorName: "Violet",
    colorHex: "#6C4C8A",
    image: "/model/optimized/tee-purple.webp",
    href: "/products/still-going-tee",
  },
  {
    id: "after-hours-tee",
    name: "After Hours Tee",
    category: "Oversized T-Shirt",
    price: 1499,
    compareAt: 1899,
    badge: "Sale",
    colorName: "Jet Black",
    colorHex: "#141414",
    image: "/model/optimized/tee-black.webp",
    href: "/products/after-hours-tee",
  },
  {
    id: "field-notes-tee",
    name: "Field Notes Tee",
    category: "Oversized T-Shirt",
    price: 2099,
    badge: "Few left",
    colorName: "Moss",
    colorHex: "#4E6B4A",
    image: "/model/optimized/tee-green.webp",
    href: "/products/field-notes-tee",
  },
  {
    id: "slow-burn-tee",
    name: "Slow Burn Tee",
    category: "Oversized T-Shirt",
    price: 1999,
    colorName: "Rose",
    colorHex: "#D1809B",
    image: "/model/optimized/tee-pink.webp",
    href: "/products/slow-burn-tee",
  },
];
