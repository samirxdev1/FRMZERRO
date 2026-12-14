import type { SVGProps } from "react";

/** Placeholder partner wordmark — a triangle mark and a solid lockup. */
export default function Rift(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 176 40" role="img" {...props}>
      <path
        d="M9 30 20 10l11 20Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <text
        x="44"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="600"
        textLength="124"
        lengthAdjust="spacing"
      >
        RIFT &amp; CO.
      </text>
    </svg>
  );
}
