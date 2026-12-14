import type { SVGProps } from "react";

/** Placeholder partner wordmark — a bisected circle mark and a medium lockup. */
export default function Meridian(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 190 40" role="img" {...props}>
      <circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M8.5 20h23" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <text
        x="44"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="500"
        textLength="138"
        lengthAdjust="spacing"
      >
        MERIDIAN
      </text>
    </svg>
  );
}
