"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import {
  ACCOUNT_LINKS,
  BRAND,
  FOOTER_HELP_LINKS,
  LEGAL_LINKS,
  NAV_LINKS,
  SOCIAL_LINKS,
  type NavLink,
} from "@/lib/constants";
import { FOOTER_COPY } from "@/lib/content";
import {
  DURATION,
  EASE_OUT_EXPO,
  STAGGER,
  TAP_SCALE,
  cardContainer,
  enterTransition,
  fadeUp,
  fastTransition,
  maskUp,
  revealItem,
  staggerContainer,
  useHoverCapable,
} from "@/lib/motion";

/* ============================================================
   Footer — the last surface on every route.
   Rulebook: DESIGN_SYSTEM.md §B (colour), §C (type), §D (spacing/radius),
   §E (motion), §F (interaction, 44px tap targets), §G (quality checklist).

   Deliberately dark (`--ink`) so it closes the page with weight, and so the
   outlined wordmark — the site's recurring signature — reads. Only `transform`
   and `opacity` animate; every text value on this surface is `--paper` at 70%
   or more, the WCAG AA floor for text on dark (§B).

   Motion is one nested cascade (§E): the block reveals on scroll, each column
   reveals inside it, and each column's links reveal inside that. Hover states
   are CSS (Tailwind's `hover:` is already `(hover: hover)`-gated); the only
   JS hover is the social lift, which needs the pointer-capability store.
   ============================================================ */

/** Focus ring for a dark surface: a paper ring on an ink offset. */
const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-ink";

/** A footer link: 44px tall, de-emphasised, brightening under the pointer. */
const LINK_CLASS = `group inline-flex min-h-11 items-center text-small text-paper/70 transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:text-paper motion-reduce:transition-none ${FOCUS_RING}`;

/** A social button: a hairline square that inverts on hover. */
const SOCIAL_BUTTON = `inline-flex size-11 items-center justify-center rounded-btn border border-paper/20 text-paper transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-paper hover:text-ink motion-reduce:transition-none ${FOCUS_RING}`;

/** The newsletter submit. */
const SUBMIT_CLASS = `group/btn inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-btn bg-paper px-5 text-nav font-medium uppercase tracking-nav text-ink transition-colors duration-[var(--dur-fast)] ease-[var(--ease-in-out)] hover:bg-paper/85 ${FOCUS_RING}`;

/** Brand icons are not part of lucide — inline SVGs keep the set consistent. */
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

/** The hairline above the signature wordmark — it draws in, left to right (§F). */
const headerLine: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: DURATION.slow, ease: EASE_OUT_EXPO } },
};

/** The link underline: 0 → 1 from the left, on hover, on focus and on the parent's group. */
function Underline() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-hover:scale-x-100 motion-reduce:transition-none"
    />
  );
}

/** A footer link — internal, so it routes through Next's <Link>. */
function FooterLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={LINK_CLASS}>
      <span className="relative inline-block">
        {label}
        <Underline />
      </span>
    </Link>
  );
}

/** One footer link column — the column reveals, then its links cascade inside it. */
function FooterColumn({
  title,
  links,
  item,
  className = "",
}: {
  title: string;
  links: NavLink[];
  item: Variants;
  className?: string;
}) {
  return (
    <motion.div variants={item} className={className}>
      <h3 className="text-micro uppercase tracking-nav text-paper">{title}</h3>
      <motion.ul variants={staggerContainer(STAGGER.tight)} className="mt-2 flex flex-col">
        {links.map((link) => (
          <motion.li key={link.href} variants={item}>
            <FooterLink href={link.href} label={link.label} />
          </motion.li>
        ))}
      </motion.ul>
    </motion.div>
  );
}

export default function Footer() {
  const reduced = useReducedMotion();
  const hoverCapable = useHoverCapable();
  const emailId = useId();

  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const item = revealItem(reduced, fadeUp);
  const mask = revealItem(reduced, maskUp);
  const line = revealItem(reduced, headerLine);
  const tight = staggerContainer(STAGGER.tight);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  }

  const lift = hoverCapable && !reduced ? { y: -2 } : undefined;
  const tap = reduced ? undefined : { scale: TAP_SCALE };

  // `once: true` — the footer is furniture; it reveals the first time and then stays put.
  const reveal = { initial: "hidden", whileInView: "show", viewport: { once: true, margin: "-80px" } } as const;

  return (
    <footer className="relative overflow-hidden bg-ink text-paper">
      <div className="mx-auto w-full max-w-content px-4 md:px-8 lg:px-12">
        {/* 1 — The newsletter */}
        <motion.div
          variants={cardContainer}
          {...reveal}
          className="grid gap-10 border-b border-paper/15 py-14 md:grid-cols-2 md:items-end lg:gap-16 lg:py-20"
        >
          <motion.div variants={tight}>
            <motion.p variants={item} className="text-micro uppercase tracking-nav text-paper/70">
              {FOOTER_COPY.newsletter.eyebrow}
            </motion.p>
            <motion.h2 variants={item} className="mt-3 text-h2 lg:text-h1">
              <span className="block overflow-hidden pb-[0.08em]">
                <motion.span variants={mask} className="block">
                  {FOOTER_COPY.newsletter.heading}
                </motion.span>
              </span>
            </motion.h2>
            <motion.p variants={item} className="mt-4 max-w-md text-small text-paper/70">
              {FOOTER_COPY.newsletter.intro}
            </motion.p>
          </motion.div>

          <motion.div variants={item} className="w-full lg:max-w-md lg:justify-self-end">
            {sent ? (
              <motion.p
                role="status"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? fastTransition : enterTransition}
                className="flex min-h-11 items-center gap-2 text-small text-paper"
              >
                <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                {FOOTER_COPY.newsletter.success}
              </motion.p>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <label htmlFor={emailId} className="sr-only">
                  {FOOTER_COPY.newsletter.placeholder}
                </label>
                <div className="group/field relative flex items-stretch gap-3 border-b border-paper/25">
                  <input
                    id={emailId}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={FOOTER_COPY.newsletter.placeholder}
                    className="min-h-11 w-full min-w-0 bg-transparent text-body text-paper placeholder:text-paper/70 focus-visible:outline-none"
                  />
                  <motion.button type="submit" whileTap={tap} className={SUBMIT_CLASS}>
                    {FOOTER_COPY.newsletter.submit}
                    <ArrowRight
                      className="size-4 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-in-out)] group-hover/btn:translate-x-0.5 motion-reduce:transition-none"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </motion.button>
                  {/* The field's underline draws in on focus or typing. */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-paper transition-transform duration-[var(--dur-base)] ease-[var(--ease-out-expo)] group-focus-within/field:scale-x-100 motion-reduce:transition-none"
                  />
                </div>
                <p className="mt-3 text-small text-paper/70">{FOOTER_COPY.newsletter.note}</p>
              </form>
            )}
          </motion.div>
        </motion.div>

        {/* 2 — Brand + the link columns */}
        <motion.div
          variants={cardContainer}
          {...reveal}
          className="grid grid-cols-2 gap-x-6 gap-y-10 py-14 sm:gap-x-8 lg:grid-cols-12 lg:py-20"
        >
          <motion.div variants={tight} className="col-span-2 lg:col-span-4 lg:pr-8">
            <motion.div variants={item}>
              <Link
                href="/"
                aria-label={`${BRAND.name} — home`}
                className={`inline-flex min-h-11 items-center rounded-btn transition-opacity duration-[var(--dur-fast)] hover:opacity-70 ${FOCUS_RING}`}
              >
                <span className="text-h3 font-bold uppercase tracking-heading">{BRAND.wordmark}</span>
              </Link>
            </motion.div>

            <motion.p variants={item} className="mt-2 max-w-xs text-small text-paper/70">
              {BRAND.tagline}. Heavyweight tees, oversized fits, made to move.
            </motion.p>

            <motion.p variants={item} className="mt-6 text-micro uppercase tracking-nav text-paper/70">
              {FOOTER_COPY.contactLabel}
            </motion.p>
            <motion.div variants={item} className="mt-1">
              <a href={`mailto:${BRAND.email}`} className={LINK_CLASS}>
                <span className="relative inline-block">
                  {BRAND.email}
                  <Underline />
                </span>
              </a>
            </motion.div>

            <motion.ul variants={tight} className="mt-6 flex items-center gap-2">
              {SOCIAL_LINKS.map((link) => (
                <motion.li key={link.href} variants={item}>
                  <motion.a
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${BRAND.name} on ${link.label}`}
                    whileHover={lift}
                    whileTap={tap}
                    className={SOCIAL_BUTTON}
                  >
                    {SOCIAL_ICONS[link.label]}
                  </motion.a>
                </motion.li>
              ))}
            </motion.ul>
          </motion.div>

          <FooterColumn
            title={FOOTER_COPY.columns.shop}
            links={NAV_LINKS}
            item={item}
            className="col-span-1 lg:col-span-3"
          />
          <FooterColumn
            title={FOOTER_COPY.columns.help}
            links={FOOTER_HELP_LINKS}
            item={item}
            className="col-span-1 lg:col-span-3"
          />
          <FooterColumn
            title={FOOTER_COPY.columns.account}
            links={ACCOUNT_LINKS}
            item={item}
            className="col-span-1 lg:col-span-2"
          />
        </motion.div>

        {/* 3 — The outlined wordmark, the site's recurring signature */}
        <motion.div aria-hidden="true" variants={item} {...reveal} className="select-none pb-6 lg:pb-10">
          <motion.span variants={line} className="block h-px w-full origin-left bg-paper/15" />
          <span className="word-outline mt-8 block whitespace-nowrap text-[clamp(3.25rem,15vw,10rem)] font-bold uppercase leading-none opacity-25">
            {BRAND.wordmark}
          </span>
        </motion.div>
      </div>

      {/* 4 — The legal row */}
      <div className="border-t border-paper/15">
        <motion.div
          variants={item}
          {...reveal}
          className="mx-auto flex w-full max-w-content flex-col gap-3 px-4 py-5 text-small text-paper/70 md:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-12"
        >
          <p>
            &copy; {BRAND.name}. {FOOTER_COPY.legal}
          </p>
          <p>{FOOTER_COPY.trust}</p>
          <ul className="flex flex-wrap items-center gap-x-6">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <FooterLink href={link.href} label={link.label} />
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </footer>
  );
}
