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
  email: "studio@frmzero.in",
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

/** Footer "Help" column — the service pages. */
export const FOOTER_HELP_LINKS: NavLink[] = [
  { label: "Shipping", href: "/pages/shipping" },
  { label: "Returns", href: "/pages/returns" },
  { label: "Size guide", href: "/pages/size-guide" },
  { label: "Track order", href: "/pages/track-order" },
  { label: "Contact", href: "/pages/contact" },
];

/** Footer legal line — the small print under the divider. */
export const LEGAL_LINKS: NavLink[] = [
  { label: "Privacy", href: "/pages/privacy" },
  { label: "Terms", href: "/pages/terms" },
  { label: "Cookies", href: "/pages/cookies" },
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

/* ============================================================
   Cart business rules — clearly named placeholders so the client
   can change them in one place. Amounts are in INR.
   ============================================================ */

/** Order subtotal at or above which shipping is free. */
export const FREE_SHIPPING_THRESHOLD = 1999; // TODO: confirm with client

/** Flat shipping fee charged below the free-shipping threshold. */
export const SHIPPING_FEE = 99; // TODO: confirm with client

/** Discount codes mapped to the percentage taken off the subtotal. */
export const DISCOUNT_CODES: Record<string, number> = { FLEX10: 10 }; // TODO: confirm with client

/** Open the mini cart automatically after an item lands in the navbar. */
export const AUTO_OPEN_MINI_CART = true;

/** Minimum and maximum quantity for a single cart line. */
export const MIN_QTY = 1;
export const MAX_QTY = 10;

/** Flip cart surfaces to their dark variants — used by the cart-page chrome. */
export const CART_PATH = "/cart";
