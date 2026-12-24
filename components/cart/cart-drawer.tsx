"use client";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatARS } from "@/lib/format";
import { CartLine } from "./cart-line";
import { useCart } from "./cart-provider";

export function CartDrawer() {
  const { items, count, subtotal, drawerOpen, setDrawerOpen } = useCart();
  const close = () => setDrawerOpen(false);
  return (
    <Dialog open={drawerOpen} onClose={close} side="right" title={`Tu carrito${count ? ` (${count})` : ""}`} footer={items.length > 0 && (
      <div className="grid gap-3">
        <p className="flex justify-between text-lg font-bold"><span>Subtotal</span><span className="nums">{formatARS(subtotal)}</span></p>
        <p className="text-sm text-graphite">Pago y envío se coordinan por WhatsApp.</p>
        <Link href="/carrito" onClick={close} className={buttonClass({ size: "lg" })}>Revisar y finalizar</Link>
      </div>
    )}>
      {items.length === 0 ? (
        <div className="grid justify-items-start gap-4 py-6">
          <p>Todavía no agregaste productos.</p>
          <Link href="/productos" onClick={close} className={buttonClass({ variant: "outline" })}>Ver productos</Link>
        </div>
      ) : <ul>{items.map((i) => <CartLine key={i.variantId} item={i} onNavigate={close} />)}</ul>}
    </Dialog>
  );
}
