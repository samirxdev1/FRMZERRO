"use client";

import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { Search, ShoppingBag, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { RollingNumber } from "@/components/ui/RollingNumber";
import {
  useCartCount,
  useCartHydrated,
  useCartLandedAt,
  useCartStore,
} from "@/lib/cart";
import {
  ACCOUNT_LINKS,
  BRAND,
  NAV_LINKS,
  SOCIAL_LINKS,
} from "@/lib/constants";
import {
  NAVBAR_PIN_RELEASE_MS,
  TAP_SCALE,
  badgePulse,
  drawerBackdrop,
  drawerContainer,
  drawerItem,
  drawerPanel,
  fadeUp,
  moveTransition,
  navContainer,
  navItem,
  navLinksGroup,
  navbarBackdrop,
  navbarShell,
  revealItem,
} from "@/lib/motion";
import { useModal } from "@/lib/use-modal";

/** Turn the bar solid once the page scrolls past this many px. */
const SOLID_THRESHOLD = 24;
/** Only retract after the user has committed to scrolling down. */
const HIDE_THRESHOLD = 120;

/* Brand icons are not part of lucide — inline SVGs keep the icon set consistent. */
const SOCIAL_ICONS: Record<string, ReactNode> = {
  Instagram: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  YouTube: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
      aria-hidden="true"
    >
      <rect x="2" y="4.5" width="20" height="15" rx="4.5" />
      <path d="M10 9.2v5.6l4.8-2.8L10 9.2Z" />
    </svg>
  ),
  X: (
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden="true">
      <path d="M17.53 3h3.02l-6.6 7.54L21.75 21h-5.9l-4.36-5.7L6.4 21H3.37l7.06-8.07L2.75 3h6.05l3.94 5.2L17.53 3Zm-1.06 16.2h1.67L7.62 4.71H5.83L16.47 19.2Z" />
    </svg>
  ),
};

/** Focus ring. Flips to `--paper` over the dark hero so it stays visible. */
function focusRing(overDark: boolean) {
  return overDark
    ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
    : "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper";
}

function Wordmark() {
  return (
    <span className="text-h3 font-bold uppercase tracking-heading">{BRAND.wordmark}</span>
  );
}

function IconButton({
  label,
  ring,
  children,
}: {
  label: string;
  ring: string;
  children: ReactNode;
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      whileTap={{ scale: TAP_SCALE }}
      className={`inline-flex size-11 items-center justify-center rounded-btn transition-opacity duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50 ${ring}`}
    >
      {children}
    </motion.button>
  );
}

/**
 * The cart icon. Registers itself so a flight can aim at it, opens the mini
 * cart on click, and pulses its badge (plus a small upward nudge) the moment a
 * flight — or an immediate add — lands. The count only paints after hydration,
 * so the first frame always matches the server.
 */
function CartButton({ ring }: { ring: string }) {
  const count = useCartCount();
  const hydrated = useCartHydrated();
  const landedAt = useCartLandedAt();
  const addCartIcon = useCartStore((state) => state.addCartIcon);
  const removeCartIcon = useCartStore((state) => state.removeCartIcon);
  const openMiniCart = useCartStore((state) => state.openMiniCart);
  const reduced = useReducedMotion();

  const badge = useAnimationControls();
  const icon = useAnimationControls();
  const landed = useRef(0);

  useEffect(() => {
    if (landedAt === landed.current) return;
    landed.current = landedAt;
    if (reduced) return;

    void badge.start({
      scale: [...badgePulse.scale],
      transition: { duration: badgePulse.duration, ease: badgePulse.ease },
    });
    void icon.start({
      y: [0, -badgePulse.nudge, 0],
      transition: { duration: badgePulse.duration, ease: badgePulse.ease },
    });
  }, [landedAt, reduced, badge, icon]);

  const show = hydrated && count > 0;

  return (
    <motion.button
      type="button"
      ref={(el) => {
        if (!el) return;
        addCartIcon(el);
        return () => removeCartIcon(el);
      }}
      onClick={openMiniCart}
      aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}
      whileTap={{ scale: TAP_SCALE }}
      className={`relative inline-flex size-11 items-center justify-center rounded-btn transition-opacity duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:opacity-70 ${ring}`}
    >
      <motion.span animate={icon} className="inline-flex" aria-hidden="true">
        <ShoppingBag className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </motion.span>
      {show && (
        <motion.span
          animate={badge}
          aria-hidden="true"
          className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-pill bg-accent px-1 text-micro text-paper"
        >
          <RollingNumber value={count} className="text-micro text-paper" />
        </motion.span>
      )}
    </motion.button>
  );
}

export default function Navbar({ active }: { active: boolean }) {
  const reduced = useReducedMotion();
  const pathname = usePathname();
  const drawerId = useId();

  const [openPath, setOpenPath] = useState<string | null>(null);
  const [retracted, setRetracted] = useState(false);
  const [atTop, setAtTop] = useState(true);

  const panelRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);

  const { scrollY } = useScroll();

  /* A flight (or an immediate add) lands → release the navbar pin 1.5s later.
     The mini cart is opened by the add flow itself, in its settle beat — not
     here — so the drawer waits for the tee to settle. `lastLanded` seeds with
     the current value so a remount never fires it spuriously. */
  const landedAt = useCartLandedAt();
  const lastLanded = useRef(landedAt);
  useEffect(() => {
    if (landedAt === lastLanded.current) return;
    lastLanded.current = landedAt;

    const timer = window.setTimeout(
      () => useCartStore.getState().unpinNavbar(),
      NAVBAR_PIN_RELEASE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [landedAt]);

  const pinned = useCartStore((state) => state.navbarPinned);

  /* The drawer is open only while the current path matches the path it was
     opened on — so any navigation (link, back/forward) closes it for free. */
  const open = openPath === pathname;
  const closeMenu = useCallback(() => setOpenPath(null), []);
  const toggleMenu = useCallback(
    () => setOpenPath((current) => (current === pathname ? null : pathname)),
    [pathname],
  );

  // Scroll lock, focus trap, Escape-to-close — shared with the mini cart.
  useModal(open, panelRef, closeMenu);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const previous = lastY.current;
    lastY.current = latest;

    setAtTop(latest < SOLID_THRESHOLD);

    if (reduced) return;
    if (latest > previous && latest > HIDE_THRESHOLD) setRetracted(true);
    else setRetracted(false);
  });

  // Every route except the home hero paints a solid bar from the first frame —
  // the transparent state exists only over the scroll-driven `/` hero.
  const onHome = pathname === "/";
  const solid = !onHome || !atTop;

  const shellState = !active ? "hidden" : reduced || !retracted || pinned ? "shown" : "away";
  const surface = solid ? "text-ink" : "text-paper";
  const ring = focusRing(!solid);

  const barContent = "text-nav font-medium uppercase";

  return (
    <>
      <motion.header
        variants={navbarShell}
        initial="hidden"
        animate={shellState}
        style={{ pointerEvents: active ? undefined : "none" }}
        className={`fixed inset-x-0 top-0 z-50 ${surface} transition-colors duration-[var(--dur-base)] ease-[var(--ease-in-out)] motion-reduce:transition-none`}
      >
        {/* Solid surface: crossfaded via opacity so we never animate background-position. */}
        <motion.div
          aria-hidden="true"
          variants={navbarBackdrop}
          initial="hidden"
          animate={solid ? "show" : "hidden"}
          className="absolute inset-0 border-b border-line bg-paper"
        />

        <div className="relative mx-auto w-full max-w-content px-4 md:px-8 lg:px-12">
          {/* Desktop — logo left, links centred, utilities right. */}
          <motion.div
            variants={navContainer}
            initial="hidden"
            animate={active ? "show" : "hidden"}
            className="hidden h-18 items-center gap-6 lg:flex"
          >
            <motion.div variants={navItem} className="flex flex-1 items-center">
              <Link
                href="/"
                aria-label={`${BRAND.name} — home`}
                className={`inline-flex min-h-11 items-center rounded-btn transition-opacity duration-[var(--dur-fast)] hover:opacity-70 ${ring}`}
              >
                <Wordmark />
              </Link>
            </motion.div>

            <motion.nav
              variants={navLinksGroup}
              aria-label="Primary"
              className="flex items-center gap-7"
            >
              {NAV_LINKS.map((link) => (
                <motion.div key={link.href} variants={navItem} className="flex">
                  <Link
                    href={link.href}
                    className={`group inline-flex min-h-11 items-center rounded-btn transition-opacity duration-[var(--dur-fast)] hover:opacity-70 ${barContent} ${link.accent && solid ? "text-accent" : ""} ${ring}`}
                  >
                    <span className="relative inline-block">
                      {link.label}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover:scale-x-100 motion-reduce:transition-none"
                      />
                    </span>
                  </Link>
                </motion.div>
              ))}
            </motion.nav>

            <motion.div
              variants={navItem}
              className="flex flex-1 items-center justify-end gap-1"
            >
              <IconButton label="Search" ring={ring}>
                <Search className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
              <IconButton label="Account" ring={ring}>
                <User className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </IconButton>
              <CartButton ring={ring} />
            </motion.div>
          </motion.div>

          {/* Mobile / tablet — hamburger left, logo centred, cart right. */}
          <motion.div
            variants={navContainer}
            initial="hidden"
            animate={active ? "show" : "hidden"}
            className="grid h-18 grid-cols-3 items-center lg:hidden"
          >
            <motion.div variants={navItem} className="flex justify-start">
              <motion.button
                type="button"
                onClick={toggleMenu}
                aria-expanded={open}
                aria-controls={drawerId}
                aria-label={open ? "Close menu" : "Open menu"}
                whileTap={{ scale: TAP_SCALE }}
                className={`inline-flex size-11 items-center justify-center rounded-btn transition-opacity duration-[var(--dur-fast)] hover:opacity-70 ${ring}`}
              >
                <span className="relative block h-4 w-6" aria-hidden="true">
                  <motion.span
                    className="absolute left-0 top-0 block h-0.5 w-full rounded-pill bg-current"
                    animate={open ? { rotate: 45, y: 7 } : { rotate: 0, y: 0 }}
                    transition={moveTransition}
                  />
                  <motion.span
                    className="absolute left-0 top-[7px] block h-0.5 w-full rounded-pill bg-current"
                    animate={{ opacity: open ? 0 : 1 }}
                    transition={moveTransition}
                  />
                  <motion.span
                    className="absolute left-0 top-[14px] block h-0.5 w-full rounded-pill bg-current"
                    animate={open ? { rotate: -45, y: -7 } : { rotate: 0, y: 0 }}
                    transition={moveTransition}
                  />
                </span>
              </motion.button>
            </motion.div>

            <motion.div variants={navItem} className="flex justify-center">
              <Link
                href="/"
                aria-label={`${BRAND.name} — home`}
                className={`inline-flex min-h-11 items-center rounded-btn transition-opacity duration-[var(--dur-fast)] hover:opacity-70 ${ring}`}
              >
                <Wordmark />
              </Link>
            </motion.div>

            <motion.div variants={navItem} className="flex justify-end">
              <CartButton ring={ring} />
            </motion.div>
          </motion.div>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            key="drawer-backdrop"
            variants={drawerBackdrop}
            initial="hidden"
            animate="show"
            exit="exit"
            onClick={closeMenu}
            aria-hidden="true"
            className="fixed inset-0 z-[60] bg-ink/60 lg:hidden"
          />
        )}

        {open && (
          <motion.div
            key="drawer-panel"
            ref={panelRef}
            id={drawerId}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            variants={drawerPanel}
            initial="hidden"
            animate="show"
            exit="exit"
            className="fixed inset-y-0 left-0 z-[70] flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-paper text-ink lg:hidden"
          >
            <div className="flex h-18 shrink-0 items-center justify-between px-4">
              <span className="text-h3 font-bold uppercase tracking-heading">
                {BRAND.wordmark}
              </span>
              <motion.button
                type="button"
                onClick={closeMenu}
                aria-label="Close menu"
                whileTap={{ scale: TAP_SCALE }}
                className="inline-flex size-11 items-center justify-center rounded-btn transition-opacity duration-[var(--dur-fast)] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
              >
                <X className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </motion.button>
            </div>

            <motion.nav
              variants={drawerContainer}
              initial="hidden"
              animate="show"
              aria-label="Mobile"
              className="flex flex-1 flex-col gap-1 px-4 pt-6"
            >
              {NAV_LINKS.map((link) => (
                <span key={link.href} className="block overflow-hidden pb-[0.08em]">
                  <motion.span
                    variants={revealItem(reduced, drawerItem)}
                    className="block"
                  >
                    <Link
                      href={link.href}
                      onClick={closeMenu}
                      className={`inline-flex min-h-11 w-full items-center text-h2 font-medium uppercase tracking-heading transition-opacity duration-[var(--dur-fast)] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper ${link.accent ? "text-accent" : ""}`}
                    >
                      {link.label}
                    </Link>
                  </motion.span>
                </span>
              ))}
            </motion.nav>

            <motion.div
              variants={drawerContainer}
              initial="hidden"
              animate="show"
              className="border-t border-line px-4 py-6"
            >
              <ul className="flex flex-col gap-1">
                {ACCOUNT_LINKS.map((link) => (
                  <motion.li key={link.href} variants={revealItem(reduced, fadeUp)}>
                    <Link
                      href={link.href}
                      onClick={closeMenu}
                      className="inline-flex min-h-11 items-center text-small text-muted transition-opacity duration-[var(--dur-fast)] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                    >
                      {link.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>

              <ul className="mt-6 flex items-center gap-2">
                {SOCIAL_LINKS.map((link) => (
                  <motion.li key={link.href} variants={revealItem(reduced, fadeUp)}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={link.label}
                      className="inline-flex size-11 items-center justify-center rounded-btn border border-line transition-opacity duration-[var(--dur-fast)] hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
                    >
                      {SOCIAL_ICONS[link.label]}
                    </a>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
