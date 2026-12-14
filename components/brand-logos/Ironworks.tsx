import type { SVGProps } from "react";

/** Placeholder partner wordmark — a nested square mark, wide and heavy. */
export default function Ironworks(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 196 40" role="img" {...props}>
      <rect
        x="8"
        y="9"
        width="22"
        height="22"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <rect x="14.5" y="15.5" width="9" height="9" rx="1.5" fill="currentColor" />
      <text
        x="46"
        y="27"
        fill="currentColor"
        fontFamily="var(--font-sans)"
        fontSize="21"
        fontWeight="700"
        textLength="142"
        lengthAdjust="spacing"
      >
        IRONWORKS
      </text>
    </svg>
  );
}
