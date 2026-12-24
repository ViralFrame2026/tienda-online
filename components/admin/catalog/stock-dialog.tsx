"use client";
import { useId, useState } from "react";
import { FormError, Swatch } from "@/components/admin/catalog/parts";
import { useAction } from "@/components/admin/catalog/use-action";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { controlClass, Input } from "@/components/ui/field";
import { adjustStock } from "@/lib/admin/catalog-product-actions";
import type { EditableProduct } from "@/lib/admin/catalog-queries";

type Variant = EditableProduct["variants"][number];
const MODES = [{ value: "add", label: "Sumar o restar", hint: "Para restar, usá un número negativo." }, { value: "set", label: "Fijar cantidad", hint: "Reemplaza el stock actual por lo que contaste." }] as const;

/** Ajuste de stock de una o varias variantes, con un único motivo. */
export function StockDialog({ variants, open, onClose, onDone }: { variants: Variant[]; open: boolean; onClose: () => void; onDone: () => void }) {
  const formId = useId();
  const { run, pending, error, fields } = useAction();
  const [mode, setMode] = useState<"add" | "set">("add");
  const [qty, setQty] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [local, setLocal] = useState("");
  const single = variants.length === 1;

  const submit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const typed = variants.map((v) => ({ v, text: (qty[v.id] ?? "").trim() })).filter((x) => x.text !== "");
    const bad = typed.find((x) => !/^-?\d{1,7}$/.test(x.text) || (mode === "set" && x.text.startsWith("-")));
    if (bad) return setLocal(`${bad.v.sku}: usá un número entero${mode === "set" ? ", de 0 en adelante" : ""}.`);
    if (!typed.length) return setLocal("Cargá al menos una cantidad.");
    setLocal("");
    run(() => adjustStock({ mode, reason, entries: typed.map((x) => ({ variantId: x.v.id, quantity: Number(x.text) })) }), { success: "Stock actualizado", inline: true, form: e.currentTarget, onOk: onDone });
  };

  return (
    <Dialog open={open} onClose={onClose} title={single ? "Ajustar stock" : `Cargar stock de ${variants.length} variantes`} footer={
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" form={formId} pending={pending}>Guardar stock</Button></div>
    }>
      <form id={formId} noValidate onSubmit={submit} className="grid gap-5">
        <FormError text={local || (fields.reason ? "" : error)} />
        <fieldset className="grid gap-1 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-semibold">Tipo de ajuste</legend>
          {MODES.map((m) => (
            <label key={m.value} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
              <input type="radio" name="mode" checked={mode === m.value} onChange={() => setMode(m.value)} className="mt-0.5 size-5 shrink-0 accent-[var(--ink)]" />
              <span><span className="block text-sm font-semibold">{m.label}</span><span className="block text-sm text-graphite">{m.hint}</span></span>
            </label>
          ))}
        </fieldset>
        {!single && (
          <div className="flex items-end gap-3">
            <div className="w-40"><Input label="Misma cantidad para todas" inputMode="text" onChange={(e) => setQty(Object.fromEntries(variants.map((v) => [v.id, e.target.value])))} /></div>
            <p className="pb-2 text-sm text-graphite">Después podés cambiar cada una.</p>
          </div>
        )}
        <ul className="divide-y divide-line border-y border-line">
          {variants.map((v) => (
            <li key={v.id} className="flex items-center gap-3 py-2">
              <Swatch hex={v.color.hex} />
              <div className="min-w-0 flex-1 text-sm"><p className="font-semibold">{v.color.name} · {v.size.name}</p><p className="nums text-graphite">Stock actual: {v.stock}</p></div>
              <div className="w-24 shrink-0"><input value={qty[v.id] ?? ""} onChange={(e) => setQty((q) => ({ ...q, [v.id]: e.target.value }))} aria-label={`Cantidad para ${v.color.name} ${v.size.name}`} placeholder={mode === "set" ? String(v.stock) : "0"}
                className={`${controlClass} nums min-h-11 text-right`} /></div>
            </li>
          ))}
        </ul>
        <Input label="Motivo" required maxLength={200} value={reason} error={fields.reason} onChange={(e) => setReason(e.target.value)} hint="Queda en el historial de inventario. Por ejemplo: ingreso de mercadería." />
      </form>
    </Dialog>
  );
}
