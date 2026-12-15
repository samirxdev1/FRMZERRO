import type { Metadata } from "next";
import CartPage from "@/components/CartPage";

export const metadata: Metadata = {
  title: "Your cart — FRMZERO",
  description:
    "Review your FRMZERO cart, update quantities, apply a discount code and head to checkout.",
};

export default function Page() {
  return <CartPage />;
}
