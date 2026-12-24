import type { Metadata } from "next";
import { Checkout } from "@/components/cart/checkout";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default async function CartPage() {
  const s = await getSettings();
  return (
    <div className="shell py-8 md:py-12">
      <h1 className="display mb-8 text-4xl md:text-5xl">Tu carrito</h1>
      <Checkout deliveryMethods={s.delivery_methods.length ? s.delivery_methods : ["A coordinar"]} shippingSummary={s.shipping_summary} />
    </div>
  );
}
