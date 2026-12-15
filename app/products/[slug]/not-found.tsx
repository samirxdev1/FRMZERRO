import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/Button";
import { PRODUCT_COPY } from "@/lib/content";

/* ============================================================
   /products/[slug] — the not-found view.
   Rulebook: DESIGN_SYSTEM.md §C / §F.

   A Server Component: no state, one line of copy and one way out. Next.js
   renders this inside the segment when `notFound()` is thrown, and adds a
   `noindex` for us — the export below only sets the tab title.
   ============================================================ */

export const metadata: Metadata = {
  title: "Not found | WTFLEX",
};

export default function ProductNotFound() {
  return (
    <>
      <Navbar active />

      <main id="main" className="pt-18">
        <div className="mx-auto flex min-h-[70svh] w-full max-w-content flex-col items-center justify-center px-4 text-center md:px-8 lg:px-12">
          <p className="text-nav font-medium uppercase tracking-nav text-muted">{PRODUCT_COPY.category}</p>
          <h1 className="mt-4 max-w-[24ch] text-h1 font-semibold tracking-heading">
            {PRODUCT_COPY.notFoundTitle}
          </h1>
          <p className="mt-4 max-w-[46ch] text-body text-muted">{PRODUCT_COPY.notFoundBody}</p>
          <Button variant="primary" href="/#main" className="mt-8">
            {PRODUCT_COPY.notFoundCta}
          </Button>
        </div>
      </main>
    </>
  );
}
