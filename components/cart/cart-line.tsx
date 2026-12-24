"use client";
import { Minus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { QuoteIssue } from "@/app/(store)/actions";
import { formatARS } from "@/lib/format";
import { useCart, type CartItem } from "./cart-provider";
import { VariantDialog } from "./variant-dialog";

const step = "grid size-11 place-items-center hover:bg-mist disabled:opacity-35";

export function CartLine({ item, issue, onNavigate, allowVariantChange = false }: { item: CartItem; issue?: QuoteIssue; onNavigate?: () => void; allowVariantChange?: boolean }) {
  const { setQuantity, remove } = useCart();
  const [editing, setEditing] = useState(false);
  const name = `${item.name}, ${item.color}, talle ${item.size}`;
  const blocked = issue && issue.code !== "INSUFFICIENT_STOCK";
  return (
    <li className="grid grid-cols-[5.5rem_1fr] gap-4 border-b border-line py-5 first:pt-0 last:border-0">
      <Link href={`/producto/${item.slug}`} onClick={onNavigate} tabIndex={-1} aria-hidden className={`relative aspect-4/5 overflow-hidden rounded-ui bg-mist ${blocked ? "opacity-50 grayscale" : ""}`}>
        {item.image && <Image src={item.image} alt="" fill sizes="88px" className="object-cover" />}
      </Link>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/producto/${item.slug}`} onClick={onNavigate} className="font-semibold hover:underline">{item.name}</Link>
            {item.isDemo && <span className="ml-2 text-xs font-semibold text-warn">Demostración</span>}
            <p className="text-sm text-graphite">{item.color}, talle {item.size}</p>
            <p className="nums text-sm text-graphite">{formatARS(item.price)} c/u</p>
            {allowVariantChange && <button type="button" onClick={() => setEditing(true)} aria-label={`Cambiar talle o color de ${name}`} className="mt-1 min-h-8 text-sm font-semibold underline underline-offset-4">Cambiar talle o color</button>}
          </div>
          <button type="button" onClick={() => remove(item.variantId)} aria-label={`Eliminar ${name}`} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-ui text-graphite hover:bg-mist hover:text-danger"><Trash2 aria-hidden className="size-4.5" /></button>
        </div>
        {issue ? (
          <div role="alert" className="flex flex-wrap items-center gap-x-3 text-sm font-medium text-danger">
            <span>{issue.code === "INSUFFICIENT_STOCK" ? `Quedan ${issue.available} y pediste ${item.quantity}.` : issue.code === "OUT_OF_STOCK" ? "Se agotó esta variante." : issue.code === "DEMO" ? "Es de demostración: no se puede pedir junto con productos reales." : "Ya no está disponible."}</span>
            <button type="button" className="min-h-8 underline underline-offset-4" onClick={() => (blocked ? remove(item.variantId) : setQuantity(item.variantId, issue.available))}>{blocked ? "Quitar del carrito" : `Llevar ${issue.available}`}</button>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div role="group" aria-label={`Cantidad de ${name}`} className="flex items-center rounded-ui border border-field">
            <button type="button" className={step} aria-label="Restar uno" disabled={item.quantity <= 1} onClick={() => setQuantity(item.variantId, item.quantity - 1)}><Minus aria-hidden className="size-4" /></button>
            <span className="nums min-w-8 text-center text-sm font-semibold" aria-live="polite">{item.quantity}</span>
            <button type="button" className={step} aria-label="Sumar uno" disabled={item.quantity >= item.stock} onClick={() => setQuantity(item.variantId, item.quantity + 1)}><Plus aria-hidden className="size-4" /></button>
          </div>
          <p className="nums font-bold" data-testid="line-total">{formatARS(item.price * item.quantity)}</p>
        </div>
      </div>
      {editing && <VariantDialog item={item} onClose={() => setEditing(false)} />}
    </li>
  );
}
