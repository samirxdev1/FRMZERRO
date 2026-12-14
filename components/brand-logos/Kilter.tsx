import type { SVGProps } from "react";

/** Placeholder partner wordmark — a diamond mark and a semibold lockup. */
export default function Kilter(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 150 40" role="img" {...props}>
      <path
        d="M20 8 32 20 20 32 8 20Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <text
        x="42"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="600"
        textLength="100"
        lengthAdjust="spacing"
      >
        KILTER
      </text>
    </svg>
  );
}
