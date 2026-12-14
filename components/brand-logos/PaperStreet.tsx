import type { SVGProps } from "react";

/** Placeholder partner wordmark — a page mark and a medium lockup. */
export default function PaperStreet(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 178 40" role="img" {...props}>
      <rect
        x="9"
        y="8"
        width="18"
        height="24"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path d="M14 16h8M14 22h8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <text
        x="42"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="500"
        textLength="128"
        lengthAdjust="spacing"
      >
        PAPER ST.
      </text>
    </svg>
  );
}
