"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useAction } from "@/components/admin/catalog/use-action";
import { Card } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/field";
import { saveProduct } from "@/lib/admin/catalog-product-actions";
import type { EditableProduct, ProductOptions } from "@/lib/admin/catalog-queries";
import { applyPercent, missingToPublish, parsePesos, pesosInput, saleState, toLocalInput, type Option } from "@/lib/admin/catalog-shared";
import { PRODUCT_STATUS_LABEL } from "@/lib/domain";
import { discountPercent, formatARS, slugify } from "@/lib/format";

const initial = (p: EditableProduct | null) => ({
  name: p?.name ?? "", slug: p?.slug ?? "", description: p?.description ?? "",
  category_id: p?.category_id ?? "", design_id: p?.design_id ?? "", size_chart_id: p?.size_chart_id ?? "",
  collection_ids: p?.collections.map((c) => c.collection_id) ?? [], tag_ids: p?.tags.map((t) => t.tag_id) ?? [],
  price: pesosInput(p?.price ?? null), sale_price: pesosInput(p?.sale_price ?? null),
  sale_starts_at: toLocalInput(p?.sale_starts_at ?? null), sale_ends_at: toLocalInput(p?.sale_ends_at ?? null),
  composition: p?.composition ?? "", care_instructions: p?.care_instructions ?? "", status: p?.status ?? "draft",
  is_featured: p?.is_featured ?? false, is_new: p?.is_new ?? false, is_upcoming: p?.is_upcoming ?? false, is_demo: p?.is_demo ?? false,
  low_stock_threshold: String(p?.low_stock_threshold ?? 3), seo_title: p?.seo_title ?? "", seo_description: p?.seo_description ?? "",
});
type Values = ReturnType<typeof initial>;
const never = () => () => {};

const SALE_TEXT = { active: "La promoción está vigente.", scheduled: "La promoción está programada.", expired: "La promoción ya terminó: se cobra el precio de lista.", none: "" };

function CheckGroup({ legend, options, value, onChange, empty }: { legend: string; options: Option[]; value: string[]; onChange: (v: string[]) => void; empty: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{legend}</legend>
      {options.length ? <div className="max-h-52 overflow-y-auto">
        {options.map((o) => <Checkbox key={o.id} label={o.name} checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((x) => x !== o.id))} />)}
      </div> : <p className="mt-1 text-sm text-graphite">{empty}</p>}
    </fieldset>
  );
}

/** Ficha del producto. Imágenes y variantes se guardan aparte, en sus propias secciones. */
export function ProductForm({ product, options, readOnly = false }: { product: EditableProduct | null; options: ProductOptions; readOnly?: boolean }) {
  const { run, pending, fields: err, error, router } = useAction();
  // Lo escrito antes de que la página termine de cargar se perdería: los campos esperan.
  const ready = useSyncExternalStore(never, () => true, () => false);
  const [v, setV] = useState<Values>(() => initial(product));
  const [saved, setSaved] = useState(v);
  const [ownSlug, setOwnSlug] = useState(Boolean(product));
  const [percent, setPercent] = useState("");
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const set = (change: Partial<Values>) => setV((x) => ({ ...x, ...change }));
  const text = (k: { [K in keyof Values]: Values[K] extends string ? K : never }[keyof Values]) => ({
    value: v[k], error: err[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set({ [k]: e.target.value }),
  });
  const check = (k: "is_featured" | "is_new" | "is_upcoming" | "is_demo") => ({ checked: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ [k]: e.target.checked }) });

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const price = parsePesos(v.price);
  const sale = parsePesos(v.sale_price);
  const withPercent = (priceText: string, percentText: string) => {
    const base = parsePesos(priceText);
    const p = Number(percentText);
    return base && /^\d{1,2}$/.test(percentText) && p > 0 ? pesosInput(applyPercent(base, p)) : null;
  };
  const formatMoney = (k: "price" | "sale_price") => () => { const n = parsePesos(v[k]); if (n !== null) set({ [k]: pesosInput(n) }); };
  const missing = product ? missingToPublish({ images: product.images.length, activeVariants: product.variants.filter((x) => x.is_active).length, upcoming: v.is_upcoming }) : [];
  const isActiveSale = product && !dirty ? SALE_TEXT[saleState(product)] : "";

  return (
    <form noValidate onSubmit={(e) => {
      e.preventDefault();
      run(() => saveProduct(product?.id ?? null, v), {
        form: e.currentTarget, success: product ? "Cambios guardados" : "Borrador creado. Ahora subí las imágenes y armá las variantes.",
        onOk: ({ id }) => { setSaved(v); if (!product) router.push(`/admin/productos/${id}`); },
      });
    }}>
      <fieldset disabled={readOnly || !ready} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <legend className="sr-only">Datos del producto</legend>
        <div className="grid min-w-0 gap-6">
          <Card title="Datos generales"><div className="grid gap-5">
            <Input label="Nombre" required maxLength={120} {...text("name")} onChange={(e) => set({ name: e.target.value, ...(!ownSlug && { slug: slugify(e.target.value) }) })} />
            <Input label="Dirección web" required maxLength={120} autoCapitalize="none" spellCheck={false} {...text("slug")} onChange={(e) => { setOwnSlug(true); set({ slug: e.target.value }); }}
              hint={product ? "Si la cambiás, los enlaces ya compartidos dejan de funcionar." : "Se completa sola a partir del nombre."} />
            <Textarea label="Descripción" rows={6} maxLength={5000} {...text("description")} hint="Contá el calce, la tela y con qué combina. Usá solo datos reales." />
          </div></Card>

          <Card title="Precio"><div className="grid gap-5">
            <div className="grid gap-5 sm:grid-cols-3">
              <Input label="Precio de lista ($)" required inputMode="numeric" placeholder="25.000" className="nums" {...text("price")} onBlur={formatMoney("price")}
                onChange={(e) => { const next = withPercent(e.target.value, percent); set({ price: e.target.value, ...(next && { sale_price: next }) }); }} />
              <Input label="% de descuento" inputMode="numeric" maxLength={2} className="nums" value={percent} placeholder={price && sale && sale < price ? String(discountPercent(price, sale)) : "Opcional"} hint="Calcula el promocional."
                onChange={(e) => { const t = e.target.value.replace(/\D/g, ""); const next = withPercent(v.price, t); setPercent(t); if (next) set({ sale_price: next }); }} />
              <Input label="Precio promocional ($)" inputMode="numeric" className="nums" {...text("sale_price")} onBlur={formatMoney("sale_price")} onChange={(e) => { setPercent(""); set({ sale_price: e.target.value }); }} hint="Vacío: sin promoción." />
            </div>
            {price && sale && sale < price ? <p className="nums text-sm" aria-live="polite">El cliente ahorra {formatARS(price - sale)} ({discountPercent(price, sale)}%). {isActiveSale}</p> : null}
            <div className="grid gap-5 sm:grid-cols-2">
              <Input label="La promoción empieza" type="datetime-local" {...text("sale_starts_at")} hint="Hora argentina. Vacío: desde ahora." />
              <Input label="La promoción termina" type="datetime-local" {...text("sale_ends_at")} hint="Hora argentina. Vacío: sin fecha de fin." />
            </div>
          </div></Card>

          <Card title="Material y cuidado"><div className="grid gap-5 sm:grid-cols-2">
            <Textarea label="Composición" rows={3} maxLength={1000} {...text("composition")} hint="Copiala de la etiqueta de la prenda." />
            <Textarea label="Cuidados" rows={3} maxLength={1000} {...text("care_instructions")} hint="Lavado, secado y planchado." />
          </div></Card>

          <Card title="Buscadores (SEO)"><div className="grid gap-5">
            <Input label="Título para buscadores" maxLength={120} {...text("seo_title")} placeholder={v.name} hint={`${v.seo_title.length} de 60 caracteres recomendados. Vacío: se usa el nombre.`} />
            <Textarea label="Descripción para buscadores" rows={3} maxLength={320} {...text("seo_description")} hint={`${v.seo_description.length} de 155 caracteres recomendados. Vacío: se usa la descripción.`} />
          </div></Card>
        </div>

        <div className="grid min-w-0 gap-6">
          <Card title="Publicación"><div className="grid gap-3">
            {product ? <>
              <Select label="Estado" {...text("status")}>{Object.entries(PRODUCT_STATUS_LABEL).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</Select>
              {missing.length > 0 && !err.status && <p className="text-sm text-warn">Para publicar falta al menos {missing.join(" y ")}.</p>}
            </> : <p className="text-sm text-graphite">Se guarda como borrador. Vas a poder publicarlo cuando tenga una imagen y una variante activa.</p>}
            <div>
              <Checkbox label="Destacado" hint="Aparece en la portada." {...check("is_featured")} />
              <Checkbox label="Nuevo" hint="Entra en Nuevos ingresos." {...check("is_new")} />
              <Checkbox label="Próximo ingreso" hint="Se ve en la tienda, pero no se puede comprar." {...check("is_upcoming")} />
              <Checkbox label="Es de demostración" hint="Se borra junto con los datos de demostración." {...check("is_demo")} />
            </div>
          </div></Card>
          <Card title="Organización"><div className="grid gap-5">
            <Select label="Categoría" {...text("category_id")}><option value="">Sin categoría</option>{options.categories.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>
            <Select label="Diseño" {...text("design_id")}><option value="">Sin diseño</option>{options.designs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>
            <Select label="Guía de medidas" {...text("size_chart_id")}><option value="">Sin guía</option>{options.charts.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>
            <CheckGroup legend="Colecciones" options={options.collections} value={v.collection_ids} onChange={(collection_ids) => set({ collection_ids })} empty="Todavía no hay colecciones." />
            <CheckGroup legend="Etiquetas" options={options.tags} value={v.tag_ids} onChange={(tag_ids) => set({ tag_ids })} empty="Todavía no hay etiquetas." />
          </div></Card>
          <Card title="Inventario"><Input label="Avisar stock bajo desde" inputMode="numeric" className="nums" {...text("low_stock_threshold")} hint="Unidades por variante." /></Card>
        </div>
      </fieldset>
      {!readOnly && (
        <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-y border-line bg-paper px-4 py-3 sm:mx-0 sm:border-x">
          <p aria-live="polite" className={`text-sm ${error ? "font-medium text-danger" : "text-graphite"}`}>{error ? (Object.keys(err).length ? "Revisá los campos marcados." : error) : dirty ? "Hay cambios sin guardar." : product ? "Todo guardado." : "Completá nombre y precio para empezar."}</p>
          <Button type="submit" pending={pending} disabled={!dirty}>{product ? "Guardar cambios" : "Crear borrador"}</Button>
        </div>
      )}
    </form>
  );
}
