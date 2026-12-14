/* ============================================================
   Brands — the marquee's logo list.
   Rulebook: DESIGN_SYSTEM.md §E / §H

   Every logo here is an ORIGINAL placeholder wordmark (no real trademarks).
   The client swaps in a real partner logo by changing the one `Logo` line per
   entry — nothing in <BrandMarquee /> needs to change.
   ============================================================ */

import type { ComponentType, SVGProps } from "react";
import Halo from "@/components/brand-logos/Halo";
import Ironworks from "@/components/brand-logos/Ironworks";
import Kilter from "@/components/brand-logos/Kilter";
import Meridian from "@/components/brand-logos/Meridian";
import Northbound from "@/components/brand-logos/Northbound";
import PaperStreet from "@/components/brand-logos/PaperStreet";
import Rift from "@/components/brand-logos/Rift";
import Volt from "@/components/brand-logos/Volt";

export type Brand = {
  id: string;
  /** Accessible name and hover label. */
  name: string;
  /** The monochrome wordmark, drawn with `currentColor`. */
  Logo: ComponentType<SVGProps<SVGSVGElement>>;
};

export const BRANDS: Brand[] = [
  { id: "northbound", name: "Northbound", Logo: Northbound },
  { id: "ironworks", name: "Ironworks", Logo: Ironworks },
  { id: "halo", name: "Halo", Logo: Halo },
  { id: "rift", name: "Rift & Co.", Logo: Rift },
  { id: "paper-street", name: "Paper St.", Logo: PaperStreet },
  { id: "volt", name: "Volt", Logo: Volt },
  { id: "meridian", name: "Meridian", Logo: Meridian },
  { id: "kilter", name: "Kilter", Logo: Kilter },
];
