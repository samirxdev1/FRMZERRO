import { formatPrice } from "@/lib/outfits";

/* ============================================================
   Price — always INR, always through the shared `en-IN` formatter, with an
   optional struck-through compare-at price.
   Rulebook: DESIGN_SYSTEM.md §B (--muted) / §C.
   ============================================================ */

type PriceProps = {
  /** Price in INR. */
  value: number;
  /** Optional "was" price — rendered struck through when higher. */
  compareAt?: number;
  /** Use the larger, heavier treatment for the cart total. */
  size?: "base" | "lg";
  className?: string;
};

export function Price({ value, compareAt, size = "base", className = "" }: PriceProps) {
  const showCompare = compareAt !== undefined && compareAt > value;

  return (
    <span className={`inline-flex items-baseline gap-2 tabular-nums ${className}`}>
      <span className={size === "lg" ? "text-h2 font-medium" : "text-body font-medium"}>
        {formatPrice(value)}
      </span>
      {showCompare && (
        <span className="text-small text-muted line-through">{formatPrice(compareAt)}</span>
      )}
    </span>
  );
}
