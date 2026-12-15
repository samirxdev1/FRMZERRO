import { describe, expect, it } from "vitest";
import {
  addLine,
  clampQty,
  computeCart,
  freeShippingRemaining,
  lineKey,
  setLineQty,
  type CartLine,
} from "./cart-math";
import { FREE_SHIPPING_THRESHOLD, MAX_QTY, MIN_QTY, SHIPPING_FEE } from "./constants";

/** A real catalogue id so the subtotal can resolve a price. */
const TEE = "still-going-tee"; // ₹1,899
const TEE_PRICE = 1899;

describe("lineKey", () => {
  it("joins the product id and size", () => {
    expect(lineKey(TEE, "M")).toBe(`${TEE}-M`);
  });
});

describe("clampQty", () => {
  it("keeps quantities inside the allowed band", () => {
    expect(clampQty(0)).toBe(MIN_QTY);
    expect(clampQty(999)).toBe(MAX_QTY);
    expect(clampQty(3.4)).toBe(3);
  });
});

describe("addLine", () => {
  it("adds a new line for a fresh product + size", () => {
    const lines = addLine([], TEE, "M");
    expect(lines).toEqual([{ id: `${TEE}-M`, productId: TEE, size: "M", qty: 1 }]);
  });

  it("increases the quantity when the same product + size is added again", () => {
    const once = addLine([], TEE, "M");
    const twice = addLine(once, TEE, "M");
    expect(twice).toHaveLength(1);
    expect(twice[0].qty).toBe(2);
  });

  it("never exceeds the maximum quantity", () => {
    const lines = addLine([], TEE, "M", MAX_QTY);
    const overflow = addLine(lines, TEE, "M", 5);
    expect(overflow[0].qty).toBe(MAX_QTY);
  });

  it("treats different sizes as separate lines", () => {
    const lines = addLine(addLine([], TEE, "M"), TEE, "L");
    expect(lines).toHaveLength(2);
  });
});

describe("setLineQty", () => {
  it("clamps and updates a line", () => {
    const lines = addLine([], TEE, "M");
    expect(setLineQty(lines, `${TEE}-M`, 99)[0].qty).toBe(MAX_QTY);
  });

  it("removes a line when the quantity drops to zero", () => {
    const lines = addLine([], TEE, "M");
    expect(setLineQty(lines, `${TEE}-M`, 0)).toHaveLength(0);
  });
});

describe("computeCart", () => {
  const lines: CartLine[] = [{ id: `${TEE}-M`, productId: TEE, size: "M", qty: 2 }];

  it("sums the subtotal and counts the items", () => {
    const totals = computeCart(lines, null);
    expect(totals.subtotal).toBe(TEE_PRICE * 2);
    expect(totals.count).toBe(2);
  });

  it("charges shipping below the free-shipping threshold", () => {
    const single: CartLine[] = [{ id: `${TEE}-M`, productId: TEE, size: "M", qty: 1 }];
    const totals = computeCart(single, null);
    expect(single[0].qty * TEE_PRICE).toBeLessThan(FREE_SHIPPING_THRESHOLD);
    expect(totals.shipping).toBe(SHIPPING_FEE);
    expect(totals.total).toBe(TEE_PRICE + SHIPPING_FEE);
  });

  it("drops shipping once the threshold is reached", () => {
    const totals = computeCart(lines, null);
    expect(totals.subtotal).toBeGreaterThanOrEqual(FREE_SHIPPING_THRESHOLD);
    expect(totals.shipping).toBe(0);
    expect(totals.total).toBe(totals.subtotal);
  });

  it("never charges shipping on an empty cart", () => {
    const totals = computeCart([], null);
    expect(totals).toEqual({ subtotal: 0, discount: 0, shipping: 0, total: 0, count: 0 });
  });

  it("applies a valid discount code as a percentage of the subtotal", () => {
    const totals = computeCart(lines, "FLEX10");
    expect(totals.discount).toBe(Math.round((totals.subtotal * 10) / 100));
    expect(totals.total).toBe(totals.subtotal - totals.discount + totals.shipping);
  });

  it("ignores an unknown discount code", () => {
    const totals = computeCart(lines, "NOPE");
    expect(totals.discount).toBe(0);
  });
});

describe("freeShippingRemaining", () => {
  it("reports the gap to the threshold, then zero", () => {
    expect(freeShippingRemaining(1000)).toBe(FREE_SHIPPING_THRESHOLD - 1000);
    expect(freeShippingRemaining(FREE_SHIPPING_THRESHOLD)).toBe(0);
    expect(freeShippingRemaining(FREE_SHIPPING_THRESHOLD + 500)).toBe(0);
  });
});
