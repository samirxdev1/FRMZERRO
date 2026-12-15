"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect } from "react";
import { useCartStore, type Toast } from "@/lib/cart";
import { moveTransition } from "@/lib/motion";
import { Button } from "./ui/Button";

/* ============================================================
   Toaster — the corner messages that carry an inline action.
   Rulebook: DESIGN_SYSTEM.md §E (transform / opacity only) / §F.

   Used for "Item removed" → Undo on the cart page, and for the demo checkout
   notice. Each toast owns its own auto-dismiss timer and its own countdown rule
   (`scaleX`, linear), so a stack of them never shares state.
   ============================================================ */

function ToastItem({ toast }: { toast: Toast }) {
  const reduced = useReducedMotion();
  const dismiss = useCartStore((state) => state.dismissToast);

  useEffect(() => {
    if (toast.duration <= 0) return;
    const timer = window.setTimeout(() => dismiss(toast.id), toast.duration);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.duration, dismiss]);

  const runAction = () => {
    toast.action?.();
    dismiss(toast.id);
  };

  return (
    <motion.li
      layout={!reduced}
      role="status"
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
      transition={moveTransition}
      className="relative overflow-hidden rounded-media bg-ink px-4 py-2 text-paper"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="text-small">{toast.message}</span>

        {toast.actionLabel && toast.action && (
          <Button variant="ghost" surface="dark" onClick={runAction} className="-mr-2 px-3">
            {toast.actionLabel}
          </Button>
        )}
      </div>

      {toast.duration > 0 && !reduced && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-paper/40"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: toast.duration / 1000, ease: "linear" }}
        />
      )}
    </motion.li>
  );
}

export function Toaster() {
  const toasts = useCartStore((state) => state.toasts);

  return (
    <ol
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-4 z-[130] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </ol>
  );
}
