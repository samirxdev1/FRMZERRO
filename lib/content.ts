/* ============================================================
   Copy — realistic, short, and in one place so it never drifts between
   sections. Rulebook: DESIGN_SYSTEM.md §G ("no lorem ipsum").

   Any factual claim (fabric weight, origin) is deliberately neutral and
   flagged `TODO: client to confirm` rather than inventing numbers.
   ============================================================ */

export const COLOUR_SPOTLIGHT_COPY = {
  eyebrow: "The Colour Edit",
  heading: "Four colours of one heavyweight tee.",
  intro:
    "The same boxy cut, dialled into four shades. Pick a colour, pick a size, and it is on its way.",
  colourLabel: "Colour",
  sizeLabel: "Size",
  addLabel: "Add to cart",
  spec: [
    {
      // TODO: client to confirm fabric spec
      title: "Fabric",
      line: "Heavyweight cotton jersey, pre-shrunk",
    },
    {
      title: "Fit",
      line: "Boxy oversized cut with a dropped shoulder",
    },
    {
      title: "Wash",
      line: "Machine wash cold, inside out, dry flat",
    },
  ],
} as const;

/** The lookbook strip — the model looks joined with the tees they wear. */
export const LOOKBOOK_COPY = {
  eyebrow: "The Lookbook",
  heading: "Four colours. One fit.",
  intro:
    "The same boxy cut, shot on the street. Pick the shade that is already yours.",
  /** The card's text link. */
  shopLink: "Shop this tee",
  /** Read out with the card index for screen readers. */
  cardLabel: (name: string, colour: string) => `${name} in ${colour}`,
} as const;

/** The dynamic product page — one tee, its colourways and its details. */
export const PRODUCT_COPY = {
  home: "Home",
  category: "T-Shirts",
  categoryHref: "/collections/t-shirts",
  colourLabel: "Colour",
  sizeLabel: "Size",
  sizeGuide: "Size guide",
  quantityLabel: "Quantity",
  /** Gallery view names — the thumbnail rail and the phone carousel. */
  viewFlat: "Flat lay",
  viewModel: "Worn",
  viewPrint: "Print detail",
  addToCart: "Add to cart",
  wishlistAdd: "Add to wishlist",
  wishlistRemove: "Remove from wishlist",
  /** Tab list — the ids double as the panel ids. */
  tabs: [
    { id: "details", label: "Details" },
    { id: "fit", label: "Fit and fabric" },
    { id: "shipping", label: "Shipping and returns" },
  ],
  fitLabel: "Fit",
  fabricLabel: "Fabric",
  careLabel: "Care",
  sizeGuideHeading: "Size guide",
  sizeGuideIntro:
    "All measurements are the garment's flat width, in inches. If you are between sizes, size down for a closer fit.",
  sizeGuideNote:
    "How to measure: lay a tee you already own flat, measure straight across the chest, and match it to the table.",
  sizeColumns: ["Size", "Chest", "Length"],
  // TODO: confirm measurements with client
  sizeRows: [
    ["S", "20", "27"],
    ["M", "21.5", "28"],
    ["L", "23", "29"],
    ["XL", "24.5", "30"],
  ],
  close: "Close",
  /** The tab list's accessible name. */
  infoTabsLabel: "Product information",
  shippingDispatch: "Dispatched within 2–3 working days across India.",
  shippingReturns: "Easy 14-day returns on unworn pieces with the tags still attached.",
  /** Shipping panel — reads the live threshold and fee from lib/constants.ts. */
  shippingFree: (amount: string) => `Free shipping on orders over ${amount}.`,
  shippingFee: (amount: string) => `Below that, a flat ${amount} shipping fee applies.`,
  related: "You may also like",
  relatedCta: "Shop T-Shirts",
  /** The product 404. */
  notFoundTitle: "We could not find that tee.",
  notFoundBody:
    "The link may be out of date, or the colourway sold out. Every tee we still have is one tap away.",
  notFoundCta: "Back to the shop",
} as const;

/** Shared strings for the mini cart and the cart page. */
export const CART_COPY = {
  title: "Your cart",
  /** The sticky summary panel's heading on the cart page. */
  summaryTitle: "Order summary",
  continueShopping: "Continue shopping",
  viewCart: "View cart",
  checkout: "Checkout",
  emptyTitle: "Your cart is empty",
  emptyBody: "Nothing in here yet. Start with the tee everyone is reaching for.",
  emptyCta: "Shop T-Shirts",
  freeShippingProgress: (amount: string) => `Add ${amount} more for free shipping`,
  freeShippingUnlocked: "You've unlocked free shipping",
  discountLabel: "Discount code",
  discountApply: "Apply",
  discountPlaceholder: "Enter code",
  discountInvalid: "That code is not valid",
  discountRemove: (code: string) => `Remove ${code}`,
  itemRemoved: "Item removed",
  undo: "Undo",
  completeTheLook: "Complete the look",
  checkoutDemo: "Checkout is not part of this demo",
  trustLine: "Secure checkout, easy 14-day returns across India.",
} as const;

/** The global footer — the newsletter, the link columns and the legal row. */
export const FOOTER_COPY = {
  newsletter: {
    eyebrow: "The list",
    heading: "First to every drop.",
    intro:
      "New colourways, restocks and studio-only releases. One email when it matters, nothing in between.",
    placeholder: "your@email.com",
    submit: "Sign up",
    success: "You are on the list. Confirm your email to lock it in.",
    note: "No spam. Unsubscribe in one click.",
  },
  columns: {
    shop: "Shop",
    help: "Help",
    account: "Account",
  },
  /** The small caps label above the studio email. */
  contactLabel: "Studio",
  legal: "All rights reserved.",
  // TODO: client to confirm origin claim
  trust: "Made in India. Shipped nationwide.",
} as const;
