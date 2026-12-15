"use client";

import { useEffect, type RefObject } from "react";

/* ============================================================
   useModal — the one implementation of "a locked, dismissing dialog".
   Rulebook: DESIGN_SYSTEM.md §F (focus, targets).

   Locks body scroll, traps Tab focus inside the panel, closes on Escape, and
   restores focus to whatever opened it. Shared by the navbar mobile drawer and
   the mini-cart drawer so the logic only lives once.
   ============================================================ */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function useModal(
  open: boolean,
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void,
): void {
  useEffect(() => {
    if (!open) return;

    const doc = document.documentElement;
    doc.classList.add("menu-lock");

    const panel = panelRef.current;
    const previouslyFocused = document.activeElement as HTMLElement | null;

    const getFocusable = () =>
      panel
        ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
            (el) => el.tabIndex >= 0 && el.offsetParent !== null,
          )
        : [];

    getFocusable()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const items = getFocusable();
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      doc.classList.remove("menu-lock");
      previouslyFocused?.focus();
    };
  }, [open, panelRef, onClose]);
}
