"use client";
import { useState } from "react";
import { adjustStock } from "@/app/admin/(panel)/inventario/actions";
import { FormError } from "@/components/admin/ops/ui";
import { useRun } from "@/components/admin/ops/use-run";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";

const MODES = { set: ["Contar", "Fijar el stock contado"], add: ["Sumar", "Ingresar unidades"], remove: ["Restar", "Sacar unidades"] } as const;
type Mode = keyof typeof MODES;

export function AdjustStock({ id, sku, name, stock }: { id: string; sku: string; name: string; stock: number }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("set");
  const [quantity, setQuantity] = useState("");
  const { pending, error, fields, run, reset } = useRun();
  const close = () => { setOpen(false); setMode("set"); setQuantity(""); reset(); };
  const n = /^\d{1,6}$/.test(quantity) ? Number(quantity) : null;
  const result = n === null ? null : mode === "set" ? n : mode === "add" ? stock + n : stock - n;
  return (
    <>
      <Button variant="outline" size="sm" className="min-h-11 md:min-h-9" onClick={() => setOpen(true)} aria-label={`Ajustar stock de ${sku}`}>Ajustar</Button>
      <Dialog open={open} onClose={close} title="Ajustar stock">
        <form className="grid gap-5" noValidate onSubmit={(e) => {
          e.preventDefault();
          const reason = String(new FormData(e.currentTarget).get("reason") ?? "");
          run(() => adjustStock(id, { mode, quantity, reason }), { success: "Stock actualizado", onDone: close });
        }}>
          <div className="text-sm"><p className="font-bold">{name}</p><p className="break-all text-graphite">{sku}</p></div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Tipo de ajuste</legend>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(MODES) as Mode[]).map((m) => (
                <label key={m} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-ui border px-2 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 ${mode === m ? "border-ink bg-ink text-on-ink" : "border-field hover:bg-mist"}`}>
                  <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="sr-only" />{MODES[m][0]}
                </label>
              ))}
            </div>
          </fieldset>
          <Input label={mode === "set" ? "Unidades contadas" : MODES[mode][1]} value={quantity} onChange={(e) => setQuantity(e.target.value)} inputMode="numeric" autoComplete="off" maxLength={6} required error={fields.quantity} />
          <p className="nums rounded-ui bg-mist px-3 py-2 text-sm" aria-live="polite">Stock actual: <strong>{stock}</strong>{result !== null && <> · Va a quedar en <strong className={result < 0 ? "text-danger" : ""}>{result}</strong></>}</p>
          <Input label="Motivo" name="reason" required maxLength={300} list={`motivos-${id}`} error={fields.reason} hint="Queda en el historial de movimientos." />
          <datalist id={`motivos-${id}`}>{["Recuento físico", "Ingreso de mercadería", "Prenda fallada", "Cambio de talle", "Venta fuera de la tienda"].map((r) => <option key={r} value={r} />)}</datalist>
          {!Object.keys(fields).length && <FormError>{error}</FormError>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={close}>Volver</Button><Button type="submit" pending={pending}>Guardar ajuste</Button></div>
        </form>
      </Dialog>
    </>
  );
}
