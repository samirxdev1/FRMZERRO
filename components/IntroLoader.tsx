"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BRAND } from "@/lib/constants";
import {
  DURATION,
  EASE_IN_OUT,
  INTRO_TIMELINE,
  introLetter,
  introLetters,
  introLine,
  introOverlay,
} from "@/lib/motion";

/** Session flag: the intro plays once per session. */
const STORAGE_KEY = "wtflex:intro";
/** Reduced-motion hold: a plain fade, per DESIGN_SYSTEM.md §E. */
const REDUCED_HOLD_MS = DURATION.base * 1000;

/* sessionStorage read as an external store. It never changes mid-session,
   so subscribing is a no-op — and the server snapshot keeps SSR consistent. */
const subscribeToSession = () => () => {};
const getSessionSnapshot = () => {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "seen";
  } catch {
    return false;
  }
};
const getServerSnapshot = () => false;

type IntroLoaderProps = {
  /** Text wordmark placeholder — swap for an <Image> logo later. */
  label?: string;
  /** Fired when the overlay starts exiting, so the page can animate in. */
  onComplete?: () => void;
};

export default function IntroLoader({ label = BRAND.wordmark, onComplete }: IntroLoaderProps) {
  const reduced = useReducedMotion();
  const seen = useSyncExternalStore(subscribeToSession, getSessionSnapshot, getServerSnapshot);
  const [finished, setFinished] = useState(false);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Returning visitors never see the intro — release the page at once.
  useEffect(() => {
    if (seen) onCompleteRef.current?.();
  }, [seen]);

  // First visit: lock scroll, then unlock + hand off as the wipe begins.
  useEffect(() => {
    if (seen) return;

    const doc = document.documentElement;
    doc.classList.add("intro-lock");

    const hold = reduced ? REDUCED_HOLD_MS : INTRO_TIMELINE.wipeDelay * 1000;
    const timer = window.setTimeout(() => {
      doc.classList.remove("intro-lock");
      try {
        window.sessionStorage.setItem(STORAGE_KEY, "seen");
      } catch {
        /* storage blocked — the intro simply replays next session */
      }
      setFinished(true);
      onCompleteRef.current?.();
    }, hold);

    return () => {
      window.clearTimeout(timer);
      doc.classList.remove("intro-lock");
    };
  }, [reduced, seen]);

  if (seen) return null;

  const letters = Array.from(label);

  return (
    <AnimatePresence>
      {!finished && (
        <motion.div
          key="intro-overlay"
          id="intro-overlay"
          aria-hidden="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink"
          variants={reduced ? undefined : introOverlay}
          initial={reduced ? { opacity: 1 } : "hidden"}
          animate={reduced ? { opacity: 1 } : "show"}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: DURATION.base, ease: EASE_IN_OUT } }
              : "exit"
          }
        >
          <div className="flex flex-col items-start">
            <motion.span
              className="flex items-end"
              variants={reduced ? undefined : introLetters}
              initial={reduced ? undefined : "hidden"}
              animate={reduced ? undefined : "show"}
            >
              {letters.map((char, index) => (
                <span
                  key={`${char}-${index}`}
                  className="inline-block overflow-hidden pb-[0.08em] leading-none"
                >
                  <motion.span
                    variants={reduced ? undefined : introLetter}
                    className="inline-block text-display font-bold text-paper"
                  >
                    {char}
                  </motion.span>
                </span>
              ))}
            </motion.span>

            <motion.span
              aria-hidden="true"
              className="mt-5 block h-0.5 w-full origin-left bg-accent"
              variants={reduced ? undefined : introLine}
              initial={reduced ? undefined : "hidden"}
              animate={reduced ? undefined : "show"}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
