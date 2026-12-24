"use client";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart-provider";

export function CartButton() {
  const { count, ready, setDrawerOpen } = useCart();
  return (
    <button type="button" onClick={() => setDrawerOpen(true)} aria-label={ready && count ? `Abrir carrito, ${count} ${count === 1 ? "artículo" : "artículos"}` : "Abrir carrito"}
      className="relative grid size-11 place-items-center rounded-ui hover:bg-mist">
      <ShoppingBag aria-hidden className="size-5" />
      {ready && count > 0 && <span aria-hidden className="nums absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-xs font-bold text-on-accent">{count > 99 ? "99+" : count}</span>}
    </button>
  );
}
