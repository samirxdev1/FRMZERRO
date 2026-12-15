/* ============================================================
   Outfits — the data source for the pinned "Dress the Model" hero.
   Rulebook: DESIGN_SYSTEM.md §H

   Paths point at the optimised assets produced by
   `node scripts/optimize-assets.mjs` (see /public/model/README.md).
   ============================================================ */

export type Outfit = {
  id: string;
  name: string;
  category: string;
  /** Price in INR. Render it through `formatPrice`, never by hand. */
  price: number;
  colorName: string;
  /** Product colour for the swatch only — never UI chrome (DESIGN_SYSTEM.md §B). */
  colorHex: string;
  /** Flat, trimmed product shot that flies in. */
  tee: string;
  /** The man actually wearing it — lands on the same canvas as MODEL_BASE. */
  look: string;
  /** Huge outlined word behind the model. */
  collectionWord: string;
  /** The product this look wears — joins to `PRODUCTS` in products.ts. */
  slug: string;
  href: string;
};

/** The man himself. Always mounted at the bottom of the model stack. */
export const MODEL_BASE = "/model/optimized/base.webp";

/**
 * Every `base.webp` / `base-with-*.webp` render shares this canvas (3:4
 * portrait, same camera, same pose), so layers crossfade with no jump.
 */
export const MODEL_CANVAS = { width: 1200, height: 1600 } as const;

/** The trimmed flat-tee canvas — sleeve-to-sleeve × collar-to-hem. */
export const TEE_CANVAS = { width: 1100, height: 959 } as const;

export const OUTFITS: Outfit[] = [
  {
    id: "still-going-purple",
    name: "Still Going Tee",
    category: "Oversized T-Shirt",
    price: 1899,
    colorName: "Violet",
    colorHex: "#6C4C8A",
    tee: "/model/optimized/tee-purple.webp",
    look: "/model/optimized/base-with-purple.webp",
    collectionWord: "VIOLET",
    slug: "still-going-tee-purple",
    href: "/products/still-going-tee-purple",
  },
  {
    id: "after-hours-black",
    name: "After Hours Tee",
    category: "Oversized T-Shirt",
    price: 1899,
    colorName: "Jet Black",
    colorHex: "#141414",
    tee: "/model/optimized/tee-black.webp",
    look: "/model/optimized/base-with-black.webp",
    collectionWord: "MIDNIGHT",
    slug: "after-hours-tee-black",
    href: "/products/after-hours-tee-black",
  },
  {
    id: "field-notes-green",
    name: "Field Notes Tee",
    category: "Oversized T-Shirt",
    price: 2099,
    colorName: "Moss",
    colorHex: "#4E6B4A",
    tee: "/model/optimized/tee-green.webp",
    look: "/model/optimized/base-with-green.webp",
    collectionWord: "FIELD",
    slug: "field-notes-tee-moss",
    href: "/products/field-notes-tee-moss",
  },
  {
    id: "slow-burn-pink",
    name: "Slow Burn Tee",
    category: "Oversized T-Shirt",
    price: 1999,
    colorName: "Rose",
    colorHex: "#D1809B",
    tee: "/model/optimized/tee-pink.webp",
    look: "/model/optimized/base-with-pink.webp",
    collectionWord: "BLUSH",
    slug: "slow-burn-tee-pink",
    href: "/products/slow-burn-tee-pink",
  },
];

const priceFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}
