import type { SVGProps } from "react";

/** Placeholder partner wordmark — a bolt mark and a compact heavy lockup. */
export default function Volt(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 128 40" role="img" {...props}>
      <path d="M21 7 9 23h7l-2 10 12-16h-7Z" fill="currentColor" />
      <text
        x="42"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="700"
        textLength="80"
        lengthAdjust="spacing"
      >
        VOLT
      </text>
    </svg>
  );
}
