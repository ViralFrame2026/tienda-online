"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import { deleteDemo, saveSettings, type SettingsSection } from "@/app/admin/(panel)/configuracion/actions";
import { ImageField } from "@/components/admin/image-upload";
import { FormError, Notice } from "@/components/admin/ops/ui";
import { useRun } from "@/components/admin/ops/use-run";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, controlClass, Input, Textarea } from "@/components/ui/field";
import { contrast, isHex, normalizePhone } from "@/lib/admin/ops-utils";
import { readableOn } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";

const Errors = createContext<Record<string, string>>({});
const useErr = (name: string) => { const e = useContext(Errors); return e[name] ?? Object.entries(e).find(([k]) => k.startsWith(`${name}.`))?.[1]; };

/** Cada sección se guarda por separado. `version` cambia cuando cambian los valores guardados y vuelve a montar los campos. */
export function Section({ id, section, title, description, version, children }: { id: string; section: SettingsSection; title: string; description?: string; version: string; children: React.ReactNode }) {
  const { pending, error, fields, run } = useRun();
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return (
    <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-20 rounded-ui border border-line bg-paper p-5">
      <h2 id={`${id}-t`} className="font-bold">{title}</h2>
      {description && <p className="mt-1 max-w-prose text-sm text-graphite">{description}</p>}
      <form className="mt-5" noValidate onChange={() => setDirty(true)} onSubmit={(e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
        run(() => saveSettings(section, data), { success: "Configuración guardada", onDone: () => setDirty(false) });
      }}>
        <Errors.Provider value={fields}><div key={version} onClick={(e) => { if ((e.target as Element).closest("button")) setDirty(true); }} className="grid gap-4 sm:grid-cols-2 [&>.full]:sm:col-span-2">{children}</div></Errors.Provider>
        <div className="mt-5 grid gap-3">
          <FormError>{error}</FormError>
          <div className="flex items-center gap-3"><Button type="submit" pending={pending}>Guardar</Button>{dirty && <span className="text-sm text-graphite">Hay cambios sin guardar</span>}</div>
        </div>
      </form>
    </section>
  );
}

export const Text = ({ name, ...p }: React.ComponentProps<typeof Input> & { name: string }) => <Input name={name} error={useErr(name)} {...p} />;
export const Area = ({ name, ...p }: React.ComponentProps<typeof Textarea> & { name: string }) => <Textarea name={name} error={useErr(name)} rows={2} {...p} />;
export { Checkbox as Check };

export function Picture(p: { label: string; name: string; value: string | null; hint?: string; maxSide?: number }) {
  const error = useErr(p.name);
  return <div><ImageField folder="brand" {...p} />{error && <p role="alert" className="mt-1 text-sm font-medium text-danger">{error}</p>}</div>;
}

export function WhatsAppNumber({ value }: { value: string }) {
  const [v, setV] = useState(value);
  const digits = normalizePhone(v);
  return (
    <div className="grid content-start gap-2">
      <Text label="Número que recibe los pedidos" name="whatsapp_number" type="tel" value={v} onChange={(e) => setV(e.target.value)} required hint={digits ? `Se guarda como ${digits}.` : "Escribilo con código de área. Ejemplo: +54 9 11 5591-2747."} />
      {digits && <a href={whatsappUrl(digits, "Prueba de la tienda online")} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "outline", size: "sm", className: "min-h-11 justify-self-start" })}>Probar el número</a>}
    </div>
  );
}

const COLOR_FIELDS = [["color_ink", "Texto y botones"], ["color_paper", "Fondo"], ["color_accent", "Acento"]] as const;
export function Colors({ initial }: { initial: Record<(typeof COLOR_FIELDS)[number][0], string> }) {
  const [c, setC] = useState(initial);
  const errors = useContext(Errors);
  const valid = COLOR_FIELDS.every(([k]) => isHex(c[k]));
  const ratio = valid ? contrast(c.color_ink, c.color_paper) : 0;
  const accent = valid ? contrast(c.color_accent, c.color_paper) : 0;
  const f = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });
  return (
    <>
      <div className="grid content-start gap-4">
        {COLOR_FIELDS.map(([k, label]) => (
          <div key={k} className="grid gap-1.5">
            <label htmlFor={k} className="text-sm font-semibold">{label}</label>
            <div className="flex gap-2">
              <input type="color" aria-label={`Elegir color: ${label}`} value={isHex(c[k]) ? c[k] : "#000000"} onChange={(e) => setC({ ...c, [k]: e.target.value.toUpperCase() })} className="size-11 shrink-0 cursor-pointer rounded-ui border border-field bg-paper p-1" />
              <input id={k} name={k} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} maxLength={7} spellCheck={false} aria-invalid={Boolean(errors[k])} className={`${controlClass} nums min-h-11`} />
            </div>
            {errors[k] && <p role="alert" className="text-sm font-medium text-danger">{errors[k]}</p>}
          </div>
        ))}
      </div>
      <div className="grid content-start gap-3">
        <p className="text-sm font-semibold">Vista previa</p>
        {valid ? (
          <div className="rounded-ui border border-line p-5" style={{ background: c.color_paper, color: c.color_ink }}>
            <p className="display text-2xl">Remera Oversize</p>
            <p className="mt-2 text-sm">Así se leen los textos de la tienda sobre el fondo.</p>
            <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
              <span className="rounded-ui px-4 py-2.5" style={{ background: c.color_ink, color: readableOn(c.color_ink) }}>Agregar al carrito</span>
              <span className="rounded-ui px-4 py-2.5" style={{ background: c.color_accent, color: readableOn(c.color_accent) }}>Oferta</span>
            </div>
          </div>
        ) : <p className="text-sm text-graphite">Completá los tres colores con el formato #RRGGBB.</p>}
        {valid && ratio >= 4.5 && <p className="text-sm text-graphite">Contraste del texto: {f(ratio)} a 1. Se lee bien.</p>}
        {valid && ratio < 4.5 && <Notice tone="warn">Contraste del texto: {f(ratio)} a 1. Con menos de 4,5 a muchas personas les cuesta leer. Elegí un texto más oscuro o un fondo más claro.</Notice>}
        {valid && accent < 3 && <Notice tone="warn">El acento casi no se distingue del fondo ({f(accent)} a 1).</Notice>}
      </div>
    </>
  );
}

const iconBtn = "grid size-11 shrink-0 place-items-center rounded-ui hover:bg-mist disabled:opacity-30";
const move = <T,>(l: T[], i: number, d: -1 | 1) => { const n = [...l]; [n[i], n[i + d]] = [n[i + d]!, n[i]!]; return n; };
let uid = 0;
const withKeys = <T,>(l: T[]) => l.map((v) => ({ key: ++uid, v }));
function RowButtons({ i, n, what, onMove, onRemove }: { i: number; n: number; what: string; onMove: (d: -1 | 1) => void; onRemove: () => void }) {
  return (
    <div className="flex">
      <button type="button" className={iconBtn} disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Subir ${what} ${i + 1}`}><ArrowUp aria-hidden className="size-4" /></button>
      <button type="button" className={iconBtn} disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Bajar ${what} ${i + 1}`}><ArrowDown aria-hidden className="size-4" /></button>
      <button type="button" className={`${iconBtn} text-danger`} onClick={onRemove} aria-label={`Quitar ${what} ${i + 1}`}><Trash2 aria-hidden className="size-4" /></button>
    </div>
  );
}

export function Benefits({ initial }: { initial: { title: string; text: string }[] }) {
  const [rows, setRows] = useState(() => withKeys(initial));
  const error = useErr("benefits");
  const set = (i: number, patch: Partial<{ title: string; text: string }>) => setRows(rows.map((r, j) => (j === i ? { ...r, v: { ...r.v, ...patch } } : r)));
  return (
    <fieldset className="full grid gap-3">
      <legend className="mb-1.5 text-sm font-semibold">Beneficios</legend>
      <input type="hidden" name="benefits" value={JSON.stringify(rows.map((r) => r.v))} />
      {rows.map((r, i) => (
        <div key={r.key} className="grid gap-2 rounded-ui border border-line p-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
          <Input label="Título" value={r.v.title} maxLength={60} onChange={(e) => set(i, { title: e.target.value })} />
          <Input label="Texto" value={r.v.text} maxLength={200} onChange={(e) => set(i, { text: e.target.value })} />
          <RowButtons i={i} n={rows.length} what="beneficio" onMove={(d) => setRows(move(rows, i, d))} onRemove={() => setRows(rows.filter((_, j) => j !== i))} />
        </div>
      ))}
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      {rows.length < 6 && <Button variant="outline" size="sm" className="min-h-11 justify-self-start" onClick={() => setRows([...rows, ...withKeys([{ title: "", text: "" }])])}><Plus aria-hidden className="size-4" />Agregar beneficio</Button>}
    </fieldset>
  );
}

export function DeliveryMethods({ initial }: { initial: string[] }) {
  const [rows, setRows] = useState(() => withKeys(initial));
  const error = useErr("delivery_methods");
  return (
    <fieldset className="full grid gap-2">
      <legend className="mb-1.5 text-sm font-semibold">Formas de entrega que elige el cliente</legend>
      <input type="hidden" name="delivery_methods" value={JSON.stringify(rows.map((r) => r.v))} />
      {rows.map((r, i) => (
        <div key={r.key} className="flex items-center gap-1">
          <input aria-label={`Forma de entrega ${i + 1}`} value={r.v} maxLength={80} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} className={`${controlClass} min-h-11`} />
          <RowButtons i={i} n={rows.length} what="forma de entrega" onMove={(d) => setRows(move(rows, i, d))} onRemove={() => setRows(rows.filter((_, j) => j !== i))} />
        </div>
      ))}
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      {rows.length < 10 && <Button variant="outline" size="sm" className="mt-1 min-h-11 justify-self-start" onClick={() => setRows([...rows, ...withKeys([""])])}><Plus aria-hidden className="size-4" />Agregar forma de entrega</Button>}
    </fieldset>
  );
}

export function DeleteDemo({ products, orders }: { products: number; orders: number }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [done, setDone] = useState<{ products: number; orders: number } | null>(null);
  const { pending, error, run, reset } = useRun();
  const close = () => { setOpen(false); setWord(""); reset(); };
  const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`;
  if (done) return <p role="status" className="text-sm font-medium text-ok">Borramos {n(done.products, "producto", "productos")} y {n(done.orders, "pedido", "pedidos")} de demostración.</p>;
  if (!products && !orders) return <p className="text-sm text-graphite">No quedan datos de demostración.</p>;
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>Borrar datos de demostración</Button>
      <Dialog open={open} onClose={close} title="Borrar datos de demostración">
        <form className="grid gap-4 text-sm" onSubmit={(e) => { e.preventDefault(); run(() => deleteDemo(word), { onDone: (r) => { setDone(r); close(); } }); }}>
          <p>Vamos a borrar para siempre {n(products, "producto", "productos")} de demostración con sus variantes, stock y movimientos, {n(orders, "pedido que los incluye", "pedidos que los incluyen")}, y las colecciones, los diseños y las guías de medidas de ejemplo.</p>
          <p className="font-medium">Tus productos, pedidos reales, páginas y configuración no se tocan.</p>
          <Input label="Escribí BORRAR para confirmar" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />
          <FormError>{error}</FormError>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={close}>Volver</Button><Button type="submit" variant="danger" pending={pending} disabled={word.trim().toUpperCase() !== "BORRAR"}>Borrar para siempre</Button></div>
        </form>
      </Dialog>
    </>
  );
}
