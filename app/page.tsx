"use client";

import { useCallback, useEffect, useState } from "react";
import BrandMarquee from "@/components/BrandMarquee";
import CartFlights from "@/components/CartFlights";
import ColourSpotlight from "@/components/ColourSpotlight";
import DressTheModel from "@/components/DressTheModel";
import FeaturedProducts from "@/components/FeaturedProducts";
import IntroLoader from "@/components/IntroLoader";
import Lookbook from "@/components/Lookbook";
import MiniCart from "@/components/MiniCart";
import Navbar from "@/components/Navbar";
import { Toaster } from "@/components/Toaster";
import { hydrateCart } from "@/lib/cart";

export default function Home() {
  const [introDone, setIntroDone] = useState(false);
  const handleIntroComplete = useCallback(() => setIntroDone(true), []);

  // Pull the saved cart in from localStorage after paint, never during render.
  useEffect(() => {
    hydrateCart();
  }, []);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[110] focus:rounded-btn focus:bg-ink focus:px-4 focus:py-3 focus:text-small focus:text-paper"
      >
        Skip to content
      </a>

      <IntroLoader onComplete={handleIntroComplete} />
      <Navbar active={introDone} />

      <main id="main">
        <DressTheModel active={introDone} />
        <FeaturedProducts />
        <BrandMarquee />
        <ColourSpotlight />
        <Lookbook />
      </main>

      <MiniCart />
      <CartFlights />
      <Toaster />
    </>
  );
}
