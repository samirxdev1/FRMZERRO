import { beforeEach, describe, expect, it } from "vitest";
import { useCartStore } from "./cart";
import { computeCart } from "./cart-math";
import { DISCOUNT_CODES, MAX_QTY, SHIPPING_FEE } from "./constants";

/* ============================================================
   Cart selectors — the numbers every cart surface reads.
   Rulebook: DESIGN_SYSTEM.md §H

   The pure maths are covered by `cart-math.test.ts`. This file drives the store
   itself so the *selectors* (count / subtotal / discount / shipping / total) are
   proven against real actions: add, setQty, remove, undoRemove, applyCode.
   ============================================================ */

/** Real catalogue ids, so subtotals resolve actual prices. */
const TEE = "still-going-tee"; // ₹1,899
const TEE_PRICE = 1899;
const TEE_BLACK = "after-hours-tee"; // ₹1,499

const state = () => useCartStore.getState();
/** The cart's selectors, exactly as the UI reads them. */
const selectors = () => computeCart(state().lines, state().code);

beforeEach(() => {
  useCartStore.setState({ lines: [], code: null, removed: null, lastAddedId: null });
});

describe("add", () => {
  it("merges the same product and size, and counts every unit", () => {
    state().add(TEE, "M");
    state().add(TEE, "M");

    expect(state().lines).toHaveLength(1);
    expect(selectors().count).toBe(2);
    expect(selectors().subtotal).toBe(TEE_PRICE * 2);
  });

  it("keeps different sizes as separate lines", () => {
    state().add(TEE, "M");
    state().add(TEE, "L");

    expect(state().lines).toHaveLength(2);
    expect(selectors().count).toBe(2);
  });

  it("never exceeds the maximum quantity on a line", () => {
    state().add(TEE, "M", MAX_QTY);
    state().add(TEE, "M", 4);

    expect(state().lines[0].qty).toBe(MAX_QTY);
    expect(selectors().count).toBe(MAX_QTY);
  });
});

describe("setQty", () => {
  it("updates the line and every derived number", () => {
    state().add(TEE, "M");
    state().setQty(`${TEE}-M`, 3);

    expect(selectors().count).toBe(3);
    expect(selectors().subtotal).toBe(TEE_PRICE * 3);
  });

  it("removes the line when the quantity reaches zero", () => {
    state().add(TEE, "M");
    state().setQty(`${TEE}-M`, 0);

    expect(state().lines).toHaveLength(0);
    expect(selectors()).toEqual({ subtotal: 0, discount: 0, shipping: 0, total: 0, count: 0 });
  });
});

describe("remove + undoRemove", () => {
  it("restores a removed line at its original position", () => {
    state().add(TEE, "M");
    state().add(TEE_BLACK, "L");
    state().add(TEE, "XL");

    const before = state().lines.map((line) => line.id);
    state().remove(`${TEE_BLACK}-L`);
    expect(state().lines.map((line) => line.id)).toEqual([
      `${TEE}-M`,
      `${TEE}-XL`,
    ]);

    state().undoRemove();
    expect(state().lines.map((line) => line.id)).toEqual(before);
  });

  it("is a no-op when nothing has been removed", () => {
    state().add(TEE, "M");
    state().undoRemove();

    expect(state().lines).toHaveLength(1);
    expect(state().removed).toBeNull();
  });
});

describe("discount codes", () => {
  it("accepts a known code, case-insensitively, and takes it off the subtotal", () => {
    state().add(TEE, "M");
    state().add(TEE, "M");

    expect(state().applyCode(" flex10 ")).toBe(true);
    expect(state().code).toBe("FLEX10");

    const totals = selectors();
    expect(totals.discount).toBe(
      Math.round((totals.subtotal * DISCOUNT_CODES.FLEX10) / 100),
    );
    expect(totals.total).toBe(totals.subtotal - totals.discount + totals.shipping);
  });

  it("rejects an unknown code and leaves the cart untaxed", () => {
    state().add(TEE, "M");

    expect(state().applyCode("NOPE")).toBe(false);
    expect(state().code).toBeNull();
    expect(selectors().discount).toBe(0);
  });

  it("clears the code on removeCode", () => {
    state().add(TEE, "M");
    state().applyCode("FLEX10");
    state().removeCode();

    expect(state().code).toBeNull();
    expect(selectors().discount).toBe(0);
  });
});

describe("shipping", () => {
  it("charges the flat fee below the threshold and drops it above", () => {
    state().add(TEE, "M"); // ₹1,899 — under ₹1,999
    expect(selectors().shipping).toBe(SHIPPING_FEE);
    expect(selectors().total).toBe(TEE_PRICE + SHIPPING_FEE);

    state().add(TEE, "M"); // ₹3,798 — over the threshold
    expect(selectors().shipping).toBe(0);
    expect(selectors().total).toBe(selectors().subtotal);
  });
});
