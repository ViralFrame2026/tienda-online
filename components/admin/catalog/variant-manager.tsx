"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { Swatch } from "@/components/admin/catalog/parts";
import { StockDialog } from "@/components/admin/catalog/stock-dialog";
import { useAction } from "@/components/admin/catalog/use-action";
import { Badge, Card, EmptyState } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { controlClass, Input } from "@/components/ui/field";
import { deleteVariant, generateVariants, setVariantsActive, updateSku } from "@/lib/admin/catalog-product-actions";
import type { EditableProduct } from "@/lib/admin/catalog-queries";
import { skuBase, type Item } from "@/lib/admin/catalog-shared";

type Variant = EditableProduct["variants"][number];

function SkuField({ variant, readOnly }: { variant: Variant; readOnly: boolean }) {
  const [sku, setSku] = useState(variant.sku);
  const { run, pending, fields } = useAction();
  const errorId = `sku-${variant.id}`;
  if (readOnly) return <span className="nums text-sm">{variant.sku}</span>;
  return (
    <form noValidate className="min-w-0" onSubmit={(e) => { e.preventDefault(); run(() => updateSku(variant.id, sku), { success: "SKU guardado", form: e.currentTarget, onOk: () => setSku((s) => s.trim().toUpperCase()) }); }}>
      <div className="flex gap-2">
        <input value={sku} onChange={(e) => setSku(e.target.value.toUpperCase())} aria-label={`SKU de ${variant.color.name} ${variant.size.name}`} aria-invalid={Boolean(fields.sku)} aria-describedby={fields.sku ? errorId : undefined}
          maxLength={60} spellCheck={false} className={`${controlClass} nums min-h-10 text-sm`} />
        {sku !== variant.sku && <Button type="submit" size="sm" pending={pending}>Guardar</Button>}
      </div>
      {fields.sku && <p id={errorId} role="alert" className="mt-1 text-sm font-medium text-danger">{fields.sku}</p>}
    </form>
  );
}

function Generator({ productId, productName, variants, colors, sizes }: { productId: string; productName: string; variants: Variant[]; colors: Item[]; sizes: Item[] }) {
  const { run, pending, fields } = useAction();
  const [picked, setPicked] = useState<{ colors: string[]; sizes: string[] }>({ colors: [], sizes: [] });
  const [base, setBase] = useState(() => skuBase(productName));
  const toggle = (key: "colors" | "sizes", id: string) => setPicked((p) => ({ ...p, [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id] }));
  const have = new Set(variants.map((v) => `${v.color.id}:${v.size.id}`));
  const total = picked.colors.length * picked.sizes.length;
  const existing = picked.colors.flatMap((c) => picked.sizes.filter((s) => have.has(`${c}:${s}`))).length;
  const missing = total - existing;
  const chip = "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-ui border border-field px-3 text-sm font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-on-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2";
  return (
    <form noValidate className="grid gap-5 rounded-ui border border-line bg-mist p-4" onSubmit={(e) => {
      e.preventDefault();
      run(() => generateVariants(productId, { colorIds: picked.colors, sizeIds: picked.sizes, base }), { form: e.currentTarget, success: missing === 1 ? "Variante creada" : `${missing} variantes creadas`, onOk: () => setPicked({ colors: [], sizes: [] }) });
    }}>
      <div><h3 className="text-sm font-bold">Crear variantes</h3><p className="text-sm text-graphite">Marcá los colores y los talles que vendés. Se crean las combinaciones que falten, con stock 0.</p></div>
      {([["colors", "Colores", colors], ["sizes", "Talles", sizes]] as const).map(([key, legend, list]) => (
        <fieldset key={key}>
          <legend className="mb-2 text-sm font-semibold">{legend}</legend>
          {list.length ? <div className="flex flex-wrap gap-2">
            {list.map((x) => (
              <label key={x.id} className={`${chip} bg-paper`}>
                <input type="checkbox" className="sr-only" checked={picked[key].includes(x.id)} onChange={() => toggle(key, x.id)} />
                {x.hex && <Swatch hex={x.hex} className="size-4" />}{x.name}
              </label>
            ))}
          </div> : <p className="text-sm text-graphite">Todavía no hay opciones. <Link href="/admin/talles-y-colores" className="font-semibold text-ink underline">Cargalas acá</Link>.</p>}
        </fieldset>
      ))}
      <div className="flex flex-wrap items-start gap-4">
        <div className="w-full sm:w-64"><Input label="Comienzo del SKU" value={base} maxLength={30} spellCheck={false} error={fields.base} hint={`Queda, por ejemplo, ${base || "REM-OVER"}-NEG-M.`} onChange={(e) => setBase(e.target.value.toUpperCase())} /></div>
        <div className="grid gap-1 sm:pt-6.5">
          <Button type="submit" pending={pending} disabled={!missing}><Plus aria-hidden className="size-4" />{missing > 0 ? `Crear ${missing} ${missing === 1 ? "variante" : "variantes"}` : "Crear variantes"}</Button>
          <p aria-live="polite" className="text-sm text-graphite">{existing > 0 && (missing ? `${existing} de ${total} ya ${existing === 1 ? "existe" : "existen"}.` : "Esas combinaciones ya existen.")}</p>
        </div>
      </div>
    </form>
  );
}

export function VariantManager({ product, colors, sizes, readOnly }: { product: EditableProduct; colors: Item[]; sizes: Item[]; readOnly: boolean }) {
  const { variants, low_stock_threshold: threshold } = product;
  const [selected, setSelected] = useState<string[]>([]);
  const [stock, setStock] = useState<{ key: number; ids: string[]; open: boolean }>({ key: 0, ids: [], open: false });
  const { run, pending } = useAction();
  const current = selected.filter((id) => variants.some((v) => v.id === id));
  const openStock = (ids: string[]) => setStock((s) => ({ key: s.key + 1, ids, open: true }));
  const bulk = (active: boolean) => run(() => setVariantsActive(current, active), { success: active ? "Variantes activadas" : "Variantes desactivadas", onOk: () => setSelected([]) });
  const total = variants.reduce((n, v) => n + (v.is_active ? v.stock : 0), 0);

  return (
    <Card title="Variantes y stock" actions={<span className="nums text-sm text-graphite">{total} unidades activas</span>}>
      <div className="grid gap-5">
        {!readOnly && <Generator key={product.name} productId={product.id} productName={product.name} variants={variants} colors={colors} sizes={sizes} />}
        {variants.length === 0 ? <EmptyState title="Sin variantes" text="El producto necesita al menos una combinación de color y talle para poder venderse." /> : (
          <div>
            {!readOnly && (
              <div className="flex min-h-14 flex-wrap items-center gap-2 border-b border-line pb-2">
                <label className="flex min-h-11 cursor-pointer items-center gap-3 pr-2 text-sm font-semibold">
                  <input type="checkbox" className="size-5 accent-[var(--ink)]" checked={current.length === variants.length} onChange={(e) => setSelected(e.target.checked ? variants.map((v) => v.id) : [])} />
                  {current.length ? `${current.length} de ${variants.length} elegidas` : "Elegir todas"}
                </label>
                {current.length > 0 && <>
                  <Button size="sm" onClick={() => openStock(current)}>Cargar stock</Button>
                  <Button size="sm" variant="outline" pending={pending} onClick={() => bulk(true)}>Activar</Button>
                  <Button size="sm" variant="outline" pending={pending} onClick={() => bulk(false)}>Desactivar</Button>
                </>}
              </div>
            )}
            <ul className="divide-y divide-line" aria-label="Variantes">
              {variants.map((v) => {
                const name = `${v.color.name} ${v.size.name}`;
                return (
                  <li key={v.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.3fr)_9rem_auto]">
                    {readOnly ? <span /> : <input type="checkbox" aria-label={`Elegir ${name}`} className="size-5 accent-[var(--ink)]" checked={current.includes(v.id)}
                      onChange={(e) => setSelected((s) => e.target.checked ? [...s, v.id] : s.filter((x) => x !== v.id))} />}
                    <div className="flex min-w-0 flex-wrap items-center gap-2"><Swatch hex={v.color.hex} /><span className="font-semibold">{v.color.name} · {v.size.name}</span>{!v.is_active && <Badge>Inactiva</Badge>}</div>
                    <div className="col-span-3 row-start-2 min-w-0 lg:col-span-1 lg:row-start-auto"><SkuField key={v.sku} variant={v} readOnly={readOnly} /></div>
                    <div className="nums flex items-center justify-end gap-2 text-sm">
                      {v.is_active && !product.is_upcoming && (v.stock === 0 ? <Badge tone="danger">Agotada</Badge> : v.stock <= threshold && <Badge tone="warn">Bajo</Badge>)}
                      <span className="font-bold" aria-label={`Stock: ${v.stock}`}>{v.stock} u.</span>
                    </div>
                    <div className="col-span-3 flex flex-wrap justify-end gap-1 lg:col-span-1">
                      <Link href={`/admin/inventario?q=${encodeURIComponent(v.sku)}`} aria-label={`Movimientos de ${name}`} className="inline-flex min-h-9 items-center rounded-ui px-3 text-sm font-semibold hover:bg-mist">Movimientos</Link>
                      {!readOnly && <>
                        <Button size="sm" variant="outline" aria-label={`Ajustar stock de ${name}`} onClick={() => openStock([v.id])}>Stock</Button>
                        <ActionButton size="sm" variant="ghost" aria-label={`${v.is_active ? "Desactivar" : "Activar"} ${name}`} action={() => setVariantsActive([v.id], !v.is_active)} success={v.is_active ? "Variante desactivada" : "Variante activada"}>{v.is_active ? "Desactivar" : "Activar"}</ActionButton>
                        <ActionButton size="sm" variant="ghost" className="text-danger!" aria-label={`Eliminar ${name}`} action={() => deleteVariant(v.id)} success="Variante eliminada"
                          confirm={{ title: "Eliminar variante", text: `Vas a eliminar ${name} (${v.sku})${v.stock ? ` con ${v.stock} unidades en stock` : ""}. Si solo querés dejar de venderla, desactivala.`, label: "Eliminar" }}>Eliminar</ActionButton>
                      </>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
      <StockDialog key={stock.key} open={stock.open} variants={variants.filter((v) => stock.ids.includes(v.id))} onClose={() => setStock((s) => ({ ...s, open: false }))}
        onDone={() => { setStock((s) => ({ ...s, open: false })); setSelected([]); }} />
    </Card>
  );
}
