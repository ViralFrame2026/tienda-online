"use client";
import { useEffect, useState } from "react";
import { getVariantOptions, type VariantOption } from "@/app/(store)/carrito/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { useCart, type CartItem } from "./cart-provider";

export function VariantDialog({ item, onClose }: { item: CartItem; onClose: () => void }) {
  const { replace } = useCart();
  const toast = useToast();
  const [options, setOptions] = useState<VariantOption[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [color, setColor] = useState(item.color);
  const [size, setSize] = useState(item.size);

  useEffect(() => {
    let alive = true;
    getVariantOptions(item.slug).then((o) => alive && setOptions(o)).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [item.slug]);

  const colors = [...new Set(options?.map((o) => o.color))];
  const sizes = options?.filter((o) => o.color === color) ?? [];
  const chosen = sizes.find((o) => o.size === size);
  return (
    <Dialog open onClose={onClose} title="Cambiar talle o color" footer={
      <Button size="lg" className="w-full" disabled={!chosen || chosen.stock < 1 || chosen.variantId === item.variantId} onClick={() => {
        if (!chosen) return;
        replace(item.variantId, { ...item, ...chosen });
        toast("Actualizamos tu carrito");
        onClose();
      }}>Guardar cambio</Button>
    }>
      <p className="mb-4 font-semibold">{item.name}</p>
      {failed ? <p role="alert" className="text-sm text-danger">No pudimos cargar las opciones. Cerrá e intentá de nuevo.</p>
        : !options ? <p role="status" className="text-sm text-graphite">Cargando opciones…</p>
        : options.length === 0 ? <p className="text-sm">Este producto ya no está disponible.</p>
        : <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Color" value={color} onChange={(e) => {
              const next = e.target.value;
              setColor(next);
              if (!options.some((o) => o.color === next && o.size === size && o.stock > 0)) setSize(options.find((o) => o.color === next && o.stock > 0)?.size ?? "");
            }}>{colors.map((c) => <option key={c}>{c}</option>)}</Select>
            <Select label="Talle" value={size} onChange={(e) => setSize(e.target.value)}>
              {!size && <option value="">Sin stock</option>}
              {sizes.map((o) => <option key={o.size} value={o.size} disabled={o.stock < 1}>{o.size}{o.stock < 1 ? " (agotado)" : ""}</option>)}
            </Select>
          </div>}
    </Dialog>
  );
}
