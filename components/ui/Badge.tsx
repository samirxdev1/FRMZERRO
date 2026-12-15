import type { ReactNode } from "react";

/* ============================================================
   Badge — a small pill for counts and states.
   Rulebook: DESIGN_SYSTEM.md §C (text-badge) / §D (rounded-pill).
   ============================================================ */

type BadgeProps = {
  children: ReactNode;
  /** `neutral` for counts, `accent` for sale, `solid` for a filled chip. */
  tone?: "neutral" | "accent" | "solid";
  className?: string;
};

const TONES: Record<NonNullable<BadgeProps["tone"]>, string> = {
  neutral: "border border-line text-muted",
  accent: "bg-accent text-paper",
  solid: "bg-ink text-paper",
};

export function Badge({ children, tone = "neutral", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-pill px-2.5 py-1 text-badge uppercase tracking-nav tabular-nums ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
