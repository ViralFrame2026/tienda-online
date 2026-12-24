"use client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useAction } from "@/components/admin/catalog/use-action";
import { saveOrder, setFlag, type FlagTable, type SortTable } from "@/lib/admin/catalog-actions";

const iconButton = "grid size-9 place-items-center rounded-ui hover:bg-mist aria-disabled:cursor-not-allowed aria-disabled:opacity-30";

/** Subir y bajar un elemento. Usa aria-disabled para no perder el foco del teclado al llegar a un extremo. */
export function OrderButtons({ table, ids, index, name, horizontal }: { table: SortTable; ids: string[]; index: number; name: string; horizontal?: boolean }) {
  const { run, pending } = useAction();
  const move = (to: number) => {
    if (pending || to < 0 || to >= ids.length) return;
    const next = [...ids];
    next.splice(to, 0, ...next.splice(index, 1));
    run(() => saveOrder(table, next), { success: `${name}: posición ${to + 1} de ${ids.length}` });
  };
  return (
    <div className={`flex ${horizontal ? "" : "flex-col"}`} aria-busy={pending || undefined}>
      <button type="button" className={iconButton} aria-label={`Mover ${name} antes`} aria-disabled={index === 0 || pending} onClick={() => move(index - 1)}><ArrowUp aria-hidden className={`size-4 ${horizontal ? "-rotate-90" : ""}`} /></button>
      <button type="button" className={iconButton} aria-label={`Mover ${name} después`} aria-disabled={index === ids.length - 1 || pending} onClick={() => move(index + 1)}><ArrowDown aria-hidden className={`size-4 ${horizontal ? "-rotate-90" : ""}`} /></button>
    </div>
  );
}

/** Interruptor que guarda en el momento. */
export function FlagSwitch({ table, id, column, value, label, name, disabled }: { table: FlagTable; id: string; column: string; value: boolean; label: string; name: string; disabled?: boolean }) {
  const { run, pending } = useAction();
  return (
    <label className={`inline-flex min-h-11 items-center gap-2 text-sm ${disabled ? "" : "cursor-pointer"} ${pending ? "opacity-60" : ""}`}>
      <input type="checkbox" role="switch" checked={pending ? !value : value} disabled={disabled || pending} aria-label={`${label}: ${name}`}
        onChange={() => run(() => setFlag(table, id, column, !value), { success: `${name}: cambio guardado` })}
        className="size-5 shrink-0 accent-[var(--ink)]" />
      {label}
    </label>
  );
}

/** Error general de un formulario dentro de un diálogo. */
export const FormError = ({ text }: { text: string }) => (text ? <p role="alert" className="rounded-ui bg-[#fbe5e3] px-3 py-2 text-sm font-medium text-danger">{text}</p> : null);
export const Swatch = ({ hex, className = "size-5" }: { hex: string; className?: string }) => <span aria-hidden className={`inline-block shrink-0 rounded-full border border-field ${className}`} style={{ backgroundColor: hex }} />;
export const linkButton = "inline-flex min-h-9 items-center rounded-ui px-3 text-sm font-semibold hover:bg-mist";
