"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { TAP_SCALE } from "@/lib/motion";

/* ============================================================
   Button — the three shared variants (primary / secondary / ghost).
   Rulebook: DESIGN_SYSTEM.md §F (rest / hover / focus / active / disabled).

   Renders a real <button> by default, or a Next <Link> when `href` is set, so
   a link that looks like a button still behaves like one for keyboard users.
   ============================================================ */

export type ButtonVariant = "primary" | "secondary" | "ghost";
/** The surface the button sits on — flips the palette + focus ring for dark. */
export type ButtonSurface = "light" | "dark";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-btn px-5 text-nav font-medium uppercase tracking-nav transition-[color,background-color,border-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-in-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none";

const VARIANTS: Record<ButtonVariant, Record<ButtonSurface, string>> = {
  primary: {
    light: "bg-ink text-paper hover:bg-ink-soft",
    dark: "bg-paper text-ink hover:bg-paper/85",
  },
  secondary: {
    light: "border border-ink bg-transparent text-ink hover:bg-ink hover:text-paper",
    dark: "border border-paper/40 bg-transparent text-paper hover:bg-paper hover:text-ink",
  },
  ghost: {
    light: "bg-transparent text-ink hover:bg-surface",
    dark: "bg-transparent text-paper hover:bg-paper/10",
  },
};

const FOCUS: Record<ButtonSurface, string> = {
  light: "focus-visible:ring-ink focus-visible:ring-offset-paper",
  dark: "focus-visible:ring-paper focus-visible:ring-offset-ink",
};

/** The variant classes, so a plain <Link> can wear a button's skin. */
export function buttonClasses(
  variant: ButtonVariant = "primary",
  className = "",
  surface: ButtonSurface = "light",
): string {
  return `${BASE} ${VARIANTS[variant][surface]} ${FOCUS[surface]} ${className}`.trim();
}

type CommonProps = {
  variant?: ButtonVariant;
  surface?: ButtonSurface;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

/**
 * The four DOM handlers framer-motion re-declares with its own signatures;
 * they are dropped so `motion.button` can take the rest of the native props.
 */
type MotionOwnedHandlers = "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd";

export type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | MotionOwnedHandlers> & {
    /** When present the button becomes a link to this route. */
    href?: string;
  };

export function Button({
  variant = "primary",
  surface = "light",
  fullWidth = false,
  className = "",
  children,
  href,
  ...rest
}: ButtonProps) {
  const reduced = useReducedMotion();
  const classes = buttonClasses(variant, `${fullWidth ? "w-full" : "w-auto"} ${className}`, surface);

  if (href) {
    return (
      <Link href={href} className={`${classes} active:scale-[0.97] motion-reduce:active:scale-100`}>
        {children}
      </Link>
    );
  }

  return (
    <motion.button
      type="button"
      whileTap={reduced ? undefined : { scale: TAP_SCALE }}
      className={classes}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
