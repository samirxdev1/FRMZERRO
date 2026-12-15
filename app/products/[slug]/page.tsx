import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/product/ProductDetail";
import { BRAND } from "@/lib/constants";
import {
  PRODUCTS,
  getColorSiblings,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/products";

/* ============================================================
   /products/[slug] — one tee, its colourways and its details.
   Rulebook: DESIGN_SYSTEM.md §H.

   A Server Component owns the data: it resolves the slug, 404s an unknown one,
   and hands the product (plus its colour siblings and related picks) to the
   client detail view. The page is fully static — `generateStaticParams` lists
   every slug, so each colourway is prerendered at build time.
   ============================================================ */

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata(
  props: PageProps<"/products/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const product = getProductBySlug(slug);

  if (!product) return { title: "Not found | WTFLEX" };

  const title = `${product.name} | WTFLEX`;
  const description = product.description;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: product.images.flat, alt: `${product.name} in ${product.colorName}` }],
    },
  };
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const product = getProductBySlug(slug);

  if (!product) notFound();

  const siblings = getColorSiblings(product);
  const related = getRelatedProducts(product);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: `https://${BRAND.domain}${product.images.flat}`,
    color: product.colorName,
    brand: { "@type": "Brand", name: BRAND.name },
    offers: {
      "@type": "Offer",
      url: `https://${BRAND.domain}${product.href}`,
      priceCurrency: "INR",
      price: product.price,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      {/* JSON-LD: `<` is escaped so the payload can never break out of the tag. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ProductDetail product={product} siblings={siblings} related={related} />
    </>
  );
}
