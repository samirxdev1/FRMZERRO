/* ============================================================
   Featured products + the colour-spotlight tee — the data source for the
   product grid, the colour spotlight, the product pages and the cart.
   Rulebook: DESIGN_SYSTEM.md §H

   Images point at the optimised assets produced by
   `node scripts/optimize-assets.mjs` — never the 4000×4000 originals and never
   the model renders. `images.flat` is the trimmed tee shot (`TEE_IMAGE`);
   `images.model` is the worn render on the shared 3:4 canvas (`MODEL_CANVAS`).
   ============================================================ */

/** The sizes every tee ships in unless a product overrides them. */
export const DEFAULT_SIZES = ["S", "M", "L", "XL"] as const;

/**
 * Every flat tee is trimmed and resized to this canvas, so `next/image` can be
 * given an exact intrinsic size and never guesses the aspect ratio.
 */
export const TEE_IMAGE = { width: 1100, height: 959 } as const;

/**
 * One cut, worn in four colours. Every product carries this group so a product
 * page can lay out the full swatch row (`getColorSiblings`).
 */
export const COLOR_GROUP = "boxy-oversized-tee";

export type Product = {
  /** Stable cart identity — never changes, even if the URL does. */
  id: string;
  /** URL segment, unique and kebab-case. Links always use `productHref(slug)`. */
  slug: string;
  /** Products that are the same tee in another colour share this. */
  colorGroup: string;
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
  images: {
    /** Flat tee product shot, trimmed to `TEE_IMAGE`. */
    flat: string;
    /** The same cut worn by the model, on the shared 3:4 canvas. */
    model: string;
  };
  /** Canonical product route — always `/products/${slug}`. */
  href: string;
  /** Available sizes. Defaults to `DEFAULT_SIZES`. */
  sizes: string[];
  description: string;
  /** Short, scannable selling points — three or four. */
  highlights: string[];
  fit: string;
  /** Neutral wording for anything factual the client still has to confirm. */
  fabric: string;
  care: string[];
};

/** The one place a product URL is built. */
export const productHref = (slug: string) => `/products/${slug}`;

const CARE_STANDARD = [
  "Machine wash cold, inside out",
  "Dry flat in the shade",
  "Warm iron, never directly on the print",
];

export const PRODUCTS: Product[] = [
  {
    id: "still-going-tee",
    slug: "still-going-tee-purple",
    colorGroup: COLOR_GROUP,
    name: "Still Going Tee",
    category: "Oversized T-Shirt",
    price: 1899,
    badge: "New",
    colorName: "Violet",
    colorHex: "#6C4C8A",
    images: {
      flat: "/model/optimized/tee-purple.webp",
      model: "/model/optimized/base-with-purple.webp",
    },
    href: productHref("still-going-tee-purple"),
    sizes: [...DEFAULT_SIZES],
    description:
      "A boxy oversized tee in a deep violet wash, cut to keep its shape and its colour. The one you reach for first, worn with everything.",
    highlights: [
      "Boxy oversized cut with a dropped shoulder",
      "Ribbed neckline that holds its shape",
      "Deep violet dye that stays after washing",
    ],
    fit: "Oversized. Size down for a closer cut.",
    // TODO: client to confirm fabric weight
    fabric: "Heavyweight cotton jersey, pre-shrunk",
    care: [...CARE_STANDARD],
  },
  {
    id: "after-hours-tee",
    slug: "after-hours-tee-black",
    colorGroup: COLOR_GROUP,
    name: "After Hours Tee",
    category: "Oversized T-Shirt",
    price: 1499,
    compareAt: 1899,
    badge: "Sale",
    colorName: "Jet Black",
    colorHex: "#141414",
    images: {
      flat: "/model/optimized/tee-black.webp",
      model: "/model/optimized/base-with-black.webp",
    },
    href: productHref("after-hours-tee-black"),
    sizes: [...DEFAULT_SIZES],
    description:
      "Jet black and easy to wear. A boxy oversized tee that reads sharp with denim, holds its depth through every wash and never looks tired.",
    highlights: [
      "Deep jet black that resists fading",
      "Boxy body, dropped shoulder, straight hem",
      "Soft hand-feel from the first wear",
    ],
    fit: "Oversized. Size down for a closer cut.",
    // TODO: client to confirm fabric weight
    fabric: "Heavyweight cotton jersey, pre-shrunk",
    care: [...CARE_STANDARD],
  },
  {
    id: "field-notes-tee",
    slug: "field-notes-tee-moss",
    colorGroup: COLOR_GROUP,
    name: "Field Notes Tee",
    category: "Oversized T-Shirt",
    price: 2099,
    badge: "Few left",
    colorName: "Moss",
    colorHex: "#4E6B4A",
    images: {
      flat: "/model/optimized/tee-green.webp",
      model: "/model/optimized/base-with-green.webp",
    },
    href: productHref("field-notes-tee-moss"),
    sizes: [...DEFAULT_SIZES],
    description:
      "A muted moss green with a utilitarian feel. Boxy, structured and quietly different — the shade that lifts a plain outfit without shouting.",
    highlights: [
      "Muted moss green, garment dyed",
      "Boxy oversized cut with a dropped shoulder",
      "Substantial fabric that stands away from the body",
    ],
    fit: "Oversized. Size down for a closer cut.",
    // TODO: client to confirm fabric weight
    fabric: "Heavyweight cotton jersey, pre-shrunk",
    care: [...CARE_STANDARD],
  },
  {
    id: "slow-burn-tee",
    slug: "slow-burn-tee-pink",
    colorGroup: COLOR_GROUP,
    name: "Slow Burn Tee",
    category: "Oversized T-Shirt",
    price: 1999,
    colorName: "Rose",
    colorHex: "#D1809B",
    images: {
      flat: "/model/optimized/tee-pink.webp",
      model: "/model/optimized/base-with-pink.webp",
    },
    href: productHref("slow-burn-tee-pink"),
    sizes: [...DEFAULT_SIZES],
    description:
      "A soft rose that keeps the oversized cut honest. Worn loose over denim or tucked, it brings a little warmth to a monochrome wardrobe.",
    highlights: [
      "Soft rose dye with a matte finish",
      "Boxy oversized cut with a dropped shoulder",
      "Holds its shape and its colour on repeat wear",
    ],
    fit: "Oversized. Size down for a closer cut.",
    // TODO: client to confirm fabric weight
    fabric: "Heavyweight cotton jersey, pre-shrunk",
    care: [...CARE_STANDARD],
  },
];

/** Look a product up by its URL segment. */
export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

/**
 * Every colourway of the same tee, in catalogue order — the product page's
 * swatch row. Includes the product itself so the row keeps a stable order and
 * the current colour can be marked selected.
 */
export function getColorSiblings(product: Product): Product[] {
  return PRODUCTS.filter((entry) => entry.colorGroup === product.colorGroup);
}

/**
 * "You may also like" — other products first, then the colour siblings of the
 * same tee. Capped at `n`.
 */
export function getRelatedProducts(product: Product, n = 4): Product[] {
  const others = PRODUCTS.filter((entry) => entry.id !== product.id);
  const rest = others.filter((entry) => entry.colorGroup !== product.colorGroup);
  const siblings = others.filter((entry) => entry.colorGroup === product.colorGroup);
  return [...rest, ...siblings].slice(0, n);
}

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
  /** The product page this colourway belongs to. */
  slug: string;
};

/** The spotlight tee: one cut, shared name / price / sizes. */
export const SPOTLIGHT_TEE = {
  name: "Boxy Oversized Tee",
  category: "Oversized T-Shirt",
  price: 1899,
  sizes: [...DEFAULT_SIZES],
} as const;

export const SPOTLIGHT_COLOURS: TeeColour[] = [
  {
    id: "boxy-oversized-tee-violet",
    colorName: "Violet",
    colorHex: "#6C4C8A",
    image: "/model/optimized/tee-purple.webp",
    slug: "still-going-tee-purple",
  },
  {
    id: "boxy-oversized-tee-black",
    colorName: "Jet Black",
    colorHex: "#141414",
    image: "/model/optimized/tee-black.webp",
    slug: "after-hours-tee-black",
  },
  {
    id: "boxy-oversized-tee-moss",
    colorName: "Moss",
    colorHex: "#4E6B4A",
    image: "/model/optimized/tee-green.webp",
    slug: "field-notes-tee-moss",
  },
  {
    id: "boxy-oversized-tee-rose",
    colorName: "Rose",
    colorHex: "#D1809B",
    image: "/model/optimized/tee-pink.webp",
    slug: "slow-burn-tee-pink",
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

const gridEntries: CatalogEntry[] = PRODUCTS.map((product) => ({
  id: product.id,
  name: product.name,
  category: product.category,
  price: product.price,
  compareAt: product.compareAt,
  colorName: product.colorName,
  colorHex: product.colorHex,
  image: product.images.flat,
  href: product.href,
  sizes: [...product.sizes],
}));

const spotlightEntries: CatalogEntry[] = SPOTLIGHT_COLOURS.map((colour) => ({
  id: colour.id,
  name: SPOTLIGHT_TEE.name,
  category: SPOTLIGHT_TEE.category,
  price: SPOTLIGHT_TEE.price,
  colorName: colour.colorName,
  colorHex: colour.colorHex,
  image: colour.image,
  href: productHref(colour.slug),
  sizes: [...SPOTLIGHT_TEE.sizes],
}));

export const CATALOG: Record<string, CatalogEntry> = Object.fromEntries(
  [...gridEntries, ...spotlightEntries].map((entry) => [entry.id, entry]),
);

export function getProduct(id: string): CatalogEntry | undefined {
  return CATALOG[id];
}
