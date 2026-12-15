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
