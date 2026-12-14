import type { SVGProps } from "react";

/** Placeholder partner wordmark — concentric rings and a light lockup. */
export default function Halo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 116 40" role="img" {...props}>
      <circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="20" cy="20" r="3.5" fill="currentColor" />
      <text
        x="42"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="400"
        textLength="66"
        lengthAdjust="spacing"
      >
        HALO
      </text>
    </svg>
  );
}
