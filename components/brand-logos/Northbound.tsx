import type { SVGProps } from "react";

/**
 * Placeholder partner wordmark — a chevron and a heavy uppercase lockup.
 * Swap the real logo in here (or point `lib/brands.ts` at another component)
 * without touching the marquee.
 */
export default function Northbound(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 200 40" role="img" {...props}>
      <path
        d="M10 29 22 11l12 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="46"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="700"
        textLength="146"
        lengthAdjust="spacing"
      >
        NORTHBOUND
      </text>
    </svg>
  );
}
