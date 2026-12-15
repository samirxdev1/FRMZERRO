/* ============================================================
   Featured products + the colour-spotlight tee — the data source for the
   product grid, the colour spotlight and the cart.
   Rulebook: DESIGN_SYSTEM.md §H

   Images point at the optimised FLAT tee shots produced by
   `node scripts/optimize-assets.mjs` — never the 4000×4000 originals and never
   the model renders. `TEE_IMAGE` is their shared trimmed size (see
   /public/model/README.md).
   ============================================================ */

/** The sizes every tee ships in unless a product overrides them. */
export const DEFAULT_SIZES = ["S", "M", "L", "XL"] as const;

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
  /** Available sizes. Defaults to `DEFAULT_SIZES`. */
  sizes: string[];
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
    sizes: [...DEFAULT_SIZES],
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
    sizes: [...DEFAULT_SIZES],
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
    sizes: [...DEFAULT_SIZES],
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
    sizes: [...DEFAULT_SIZES],
  },
];

/* ============================================================
   Colour spotlight — ONE tee, four colourways.
   Each colourway carries its own product id so the cart can tell the colours
   apart (the cart line keys on `productId`), while the cut, name and price are
   shared across the row.
   ============================================================ */

export type TeeColour = {
  /** Variant product id — uniquely identifies the colour in the cart. */
  id: string;
  colorName: string;
  colorHex: string;
  /** Flat tee shot for this colourway. */
  image: string;
};

/** The spotlight tee: one cut, shared name / price / sizes. */
export const SPOTLIGHT_TEE = {
  name: "Boxy Oversized Tee",
  category: "Oversized T-Shirt",
  price: 1899,
  sizes: [...DEFAULT_SIZES],
  href: "/products/boxy-oversized-tee",
} as const;

export const SPOTLIGHT_COLOURS: TeeColour[] = [
  {
    id: "boxy-oversized-tee-violet",
    colorName: "Violet",
    colorHex: "#6C4C8A",
    image: "/model/optimized/tee-purple.webp",
  },
  {
    id: "boxy-oversized-tee-black",
    colorName: "Jet Black",
    colorHex: "#141414",
    image: "/model/optimized/tee-black.webp",
  },
  {
    id: "boxy-oversized-tee-moss",
    colorName: "Moss",
    colorHex: "#4E6B4A",
    image: "/model/optimized/tee-green.webp",
  },
  {
    id: "boxy-oversized-tee-rose",
    colorName: "Rose",
    colorHex: "#D1809B",
    image: "/model/optimized/tee-pink.webp",
  },
];

/* ============================================================
   Catalogue — one flat lookup the cart reads to resolve a `productId`
   (from a grid card OR a spotlight colourway) back to name, price, colour
   and image. Nothing downstream needs the product's shape beyond this.
   ============================================================ */

export type CatalogEntry = {
  id: string;
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  colorName: string;
  colorHex: string;
  image: string;
  href: string;
  sizes: string[];
};

const gridEntries: CatalogEntry[] = PRODUCTS.map((product) => ({ ...product }));

const spotlightEntries: CatalogEntry[] = SPOTLIGHT_COLOURS.map((colour) => ({
  id: colour.id,
  name: SPOTLIGHT_TEE.name,
  category: SPOTLIGHT_TEE.category,
  price: SPOTLIGHT_TEE.price,
  colorName: colour.colorName,
  colorHex: colour.colorHex,
  image: colour.image,
  href: SPOTLIGHT_TEE.href,
  sizes: [...SPOTLIGHT_TEE.sizes],
}));

export const CATALOG: Record<string, CatalogEntry> = Object.fromEntries(
  [...gridEntries, ...spotlightEntries].map((entry) => [entry.id, entry]),
);

export function getProduct(id: string): CatalogEntry | undefined {
  return CATALOG[id];
}
