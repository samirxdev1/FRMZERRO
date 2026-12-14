"use client";

import { useCallback, useState } from "react";
import DressTheModel from "@/components/DressTheModel";
import IntroLoader from "@/components/IntroLoader";
import Navbar from "@/components/Navbar";
import ShopTheLook from "@/components/ShopTheLook";

export default function Home() {
  const [introDone, setIntroDone] = useState(false);
  const handleIntroComplete = useCallback(() => setIntroDone(true), []);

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
        <ShopTheLook />
      </main>
    </>
  );
}
