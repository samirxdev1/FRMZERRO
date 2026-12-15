import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import Footer from "@/components/Footer";
import { BRAND } from "@/lib/constants";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  // Resolves the Open Graph / Twitter images the product pages emit.
  metadataBase: new URL(`https://${BRAND.domain}`),
  title: "FRMZERO — Wear the Noise",
  description:
    "FRMZERO is a premium Indian streetwear label built around heavyweight T-shirts, oversized fits and pieces made to move.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

/**
 * Runs before paint so returning visitors never see a flash of the intro,
 * and first-time visitors get an immediate scroll lock while the intro plays.
 */
const INTRO_BOOTSTRAP = `(function(){try{var d=document.documentElement;if(sessionStorage.getItem("wtflex:intro")==="seen"){d.setAttribute("data-intro","seen");}else{d.classList.add("intro-lock");setTimeout(function(){if(d.querySelector("#intro-overlay")){d.classList.remove("intro-lock");}},6000);}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${poppins.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_BOOTSTRAP }} />
      </head>
      <body className="min-h-full bg-paper font-sans text-ink">
        {children}
        <Footer />
      </body>
    </html>
  );
}
