/* ============================================================
   Brand + navigation data — single source of truth.
   Rulebook: DESIGN_SYSTEM.md §H
   ============================================================ */

export const BRAND = {
  /** Swap the text wordmark for an <Image> logo later — see <Wordmark />. */
  wordmark: "FRMZERO",
  name: "FRMZERO",
  tagline: "Wear the noise",
  domain: "wtflex.in",
  email: "studio@wtflex.in",
} as const;

export type NavLink = {
  label: string;
  href: string;
  /** Marks the sale entry so it can carry the single accent colour. */
  accent?: boolean;
};

export const NAV_LINKS: NavLink[] = [
  { label: "New Arrivals", href: "/collections/new-arrivals" },
  { label: "T-Shirts", href: "/collections/t-shirts" },
  { label: "Oversized", href: "/collections/oversized" },
  { label: "Jackets", href: "/collections/jackets" },
  { label: "Jeans", href: "/collections/jeans" },
  { label: "Accessories", href: "/collections/accessories" },
  { label: "Sale", href: "/collections/sale", accent: true },
];

export const ACCOUNT_LINKS: NavLink[] = [
  { label: "My Account", href: "/account" },
  { label: "Orders", href: "/account/orders" },
  { label: "Returns", href: "/pages/returns" },
  { label: "Help", href: "/pages/help" },
];

export const SOCIAL_LINKS: { label: string; href: string }[] = [
  { label: "Instagram", href: "https://instagram.com" },
  { label: "YouTube", href: "https://youtube.com" },
  { label: "X", href: "https://x.com" },
];

/** Placeholder cart quantity for the navbar badge. */
export const CART_COUNT = 2;

/* ============================================================
   "Dress the Model" — scroll length + where the flying tee lands.
   Rulebook: DESIGN_SYSTEM.md §E
   ============================================================ */

/**
 * How much scroll one outfit is worth, in `svh`. The pinned track is
 * `OUTFITS.length * SCROLL_PER_OUTFIT + 100svh`, so one wheel notch only nudges
 * the timeline instead of jumping a whole outfit.
 *
 * Mirrored by `--scroll-per-outfit` in app/globals.css, which is what actually
 * paints the track height (CSS can swap the value at the `lg` breakpoint without
 * a hydration-time layout shift).
 */
export const SCROLL_PER_OUTFIT = { desktop: 520, mobile: 440 } as const;

/**
 * Where the flat tee lands comes from `lib/shirt-targets.json` — measured per
 * colour by `node scripts/measure-shirt.mjs` against the worn render on the
 * shared 3:4 canvas (`cx`, `cy` = the shirt's centre; `w`, `h` = its size,
 * sleeves included), all as fractions of that canvas. Nothing here guesses it.
 */
