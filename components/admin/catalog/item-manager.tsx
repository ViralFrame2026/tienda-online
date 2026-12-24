"use client";
import { Plus } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { FlagSwitch, FormError, OrderButtons, Swatch } from "@/components/admin/catalog/parts";
import { useAction } from "@/components/admin/catalog/use-action";
import { ImageField } from "@/components/admin/image-upload";
import { Badge, Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import { deleteItem, saveItem } from "@/lib/admin/catalog-actions";
import { hasField, isSortable, KINDS, type Item, type Kind } from "@/lib/admin/catalog-shared";
import { slugify } from "@/lib/format";

const RULES = [
  { value: "manual", label: "Manual", hint: "Muestra los productos que tienen elegida esta categoría en su ficha." },
  { value: "on_sale", label: "Ofertas", hint: "Se arma sola con los productos que tienen un precio promocional vigente." },
  { value: "new_arrivals", label: "Nuevos ingresos", hint: "Se arma sola con los productos marcados como nuevos." },
] as const;

const DELETE_EFFECT: Record<Kind, (n: number) => string> = {
  categories: (n) => n ? `${n === 1 ? "1 producto queda" : `${n} productos quedan`} sin categoría. ` : "",
  collections: (n) => n ? `${n === 1 ? "1 producto sale" : `${n} productos salen`} de la colección, pero no se ${n === 1 ? "borra" : "borran"}. ` : "",
  designs: (n) => n ? `${n === 1 ? "1 producto queda" : `${n} productos quedan`} sin diseño. ` : "",
  tags: (n) => n ? `Se quita de ${n === 1 ? "1 producto" : `${n} productos`}. ` : "",
  sizes: (n) => n ? `Lo usan ${n} variantes, así que no se va a poder eliminar. ` : "",
  colors: (n) => n ? `Lo usan ${n} variantes, así que no se va a poder eliminar. ` : "",
};

function ItemForm({ kind, item, formId, form, onDone }: { kind: Kind; item: Item | null; formId: string; form: ReturnType<typeof useAction>; onDone: () => void }) {
  const cfg = KINDS[kind];
  const has = (f: Parameters<typeof hasField>[1]) => hasField(kind, f);
  const [v, setV] = useState({
    name: item?.name ?? "", slug: item?.slug ?? "", description: item?.description ?? "", image_url: item?.image_url ?? null, rule: item?.rule ?? "manual",
    is_visible: item?.is_visible ?? true, is_featured: item?.is_featured ?? false, is_demo: item?.is_demo ?? false, hex: item?.hex ?? "#111111",
  });
  const [ownSlug, setOwnSlug] = useState(Boolean(item));
  const set = (change: Partial<typeof v>) => setV((x) => ({ ...x, ...change }));
  const err = form.fields;
  return (
    <form id={formId} noValidate className="grid gap-5" onSubmit={(e) => {
      e.preventDefault();
      form.run(() => saveItem(kind, item?.id ?? null, v), { success: cfg.saved, inline: true, form: e.currentTarget, onOk: onDone });
    }}>
      {form.error && !Object.keys(err).length && <FormError text={form.error} />}
      <Input label="Nombre" required maxLength={80} autoFocus value={v.name} error={err.name}
        onChange={(e) => set({ name: e.target.value, ...(!ownSlug && { slug: slugify(e.target.value) }) })} />
      {has("slug") && <Input label="Dirección web" required value={v.slug} error={err.slug} autoCapitalize="none" spellCheck={false}
        hint={item ? "Si la cambiás, los enlaces ya compartidos dejan de funcionar." : "Se completa sola a partir del nombre."}
        onChange={(e) => { setOwnSlug(true); set({ slug: e.target.value }); }} />}
      {has("hex") && (
        <div className="flex items-end gap-3">
          <Input label="Selector" type="color" className="w-20 p-1" value={/^#[0-9a-f]{6}$/i.test(v.hex) ? v.hex : "#000000"} onChange={(e) => set({ hex: e.target.value.toUpperCase() })} />
          <div className="flex-1"><Input label="Código del color" required maxLength={7} value={v.hex} error={err.hex} spellCheck={false} onChange={(e) => set({ hex: e.target.value })} /></div>
        </div>
      )}
      {has("description") && <Textarea label="Descripción" rows={3} value={v.description} error={err.description} onChange={(e) => set({ description: e.target.value })} />}
      {has("image") && <ImageField label="Imagen" folder="taxonomy" value={v.image_url} onChange={(image_url) => set({ image_url })} hint="JPG, PNG, WebP o AVIF. Se optimiza sola." />}
      {err.image_url && <FormError text={err.image_url} />}
      {has("rule") && (
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-semibold">Cómo se arma</legend>
          {RULES.map((r) => (
            <label key={r.value} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
              <input type="radio" name="rule" value={r.value} checked={v.rule === r.value} onChange={() => set({ rule: r.value })} className="mt-0.5 size-5 shrink-0 accent-[var(--ink)]" />
              <span><span className="block text-sm font-semibold">{r.label}</span><span className="block text-sm text-graphite">{r.hint}</span></span>
            </label>
          ))}
        </fieldset>
      )}
      {(has("visible") || has("featured") || has("demo")) && <div>
        {has("visible") && <Checkbox label="Visible en la tienda" checked={v.is_visible} onChange={(e) => set({ is_visible: e.target.checked })} />}
        {has("featured") && <Checkbox label="Destacada" hint="Aparece en la portada." checked={v.is_featured} onChange={(e) => set({ is_featured: e.target.checked })} />}
        {has("demo") && <Checkbox label="Es de demostración" hint="Se borra junto con los datos de demostración. Destildalo para conservarla." checked={v.is_demo} onChange={(e) => set({ is_demo: e.target.checked })} />}
      </div>}
    </form>
  );
}

function ItemDialog({ kind, item, open, onClose }: { kind: Kind; item: Item | null; open: boolean; onClose: () => void }) {
  const formId = useId();
  const form = useAction();
  return (
    <Dialog open={open} onClose={onClose} title={item ? `Editar ${KINDS[kind].one}` : KINDS[kind].newLabel} footer={
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" form={formId} pending={form.pending}>Guardar</Button></div>
    }><ItemForm kind={kind} item={item} formId={formId} form={form} onDone={onClose} /></Dialog>
  );
}

/** Lista administrable de categorías, colecciones, diseños, etiquetas, talles o colores. */
export function ItemManager({ kind, items, description, embedded }: { kind: Kind; items: Item[]; description: string; embedded?: boolean }) {
  const cfg = KINDS[kind];
  // `key` cambia en cada apertura: el formulario y sus errores arrancan limpios.
  const [dialog, setDialog] = useState<{ key: number; item: Item | null; open: boolean }>({ key: 0, item: null, open: false });
  const show = (item: Item | null) => setDialog((d) => ({ key: d.key + 1, item, open: true }));
  const ids = items.map((i) => i.id);
  const usage = (n: number) => kind === "sizes" || kind === "colors" ? (n === 1 ? "1 variante" : `${n} variantes`) : n === 1 ? "1 producto" : `${n} productos`;
  const addButton = <Button size={embedded ? "sm" : "md"} onClick={() => show(null)}><Plus aria-hidden className="size-4" />{cfg.newLabel}</Button>;

  const list = items.length === 0
    ? <EmptyState title={`Todavía no hay ${cfg.title.toLowerCase()}`} text={description} action={embedded ? undefined : addButton} />
    : (
      <ul className="divide-y divide-line rounded-ui border border-line bg-paper" aria-label={cfg.title}>
        {items.map((it, i) => (
          <li key={it.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 sm:flex-nowrap">
            {isSortable(kind) && <OrderButtons table={kind as Exclude<Kind, "tags">} ids={ids} index={i} name={it.name} />}
            {hasField(kind, "image") && (
              <div className="relative size-14 shrink-0 overflow-hidden rounded-ui bg-mist">{it.image_url && <Image src={it.image_url} alt="" fill sizes="56px" className="object-cover" />}</div>
            )}
            {it.hex && <Swatch hex={it.hex} className="size-8" />}
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold"><span className="break-words">{it.name}</span>
                {it.rule && it.rule !== "manual" && <Badge>Automática</Badge>}{it.is_demo && <Badge tone="warn">Demo</Badge>}{it.is_featured && <Badge tone="dark">Destacada</Badge>}</p>
              <p className="text-sm break-words text-graphite">{[it.hex ?? (it.slug && `/${it.slug}`), it.rule && it.rule !== "manual" ? null : usage(it.uses)].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="flex w-full flex-wrap items-center justify-end gap-1 sm:w-auto sm:flex-nowrap">
              {hasField(kind, "visible") && <FlagSwitch table={kind as "categories"} id={it.id} column="is_visible" value={Boolean(it.is_visible)} label="Visible" name={it.name} />}
              <Button variant="ghost" size="sm" onClick={() => show(it)} aria-label={`Editar ${it.name}`}>Editar</Button>
              <ActionButton variant="ghost" size="sm" className="text-danger!" aria-label={`Eliminar ${it.name}`} action={() => deleteItem(kind, it.id)} success={cfg.removed}
                confirm={{ title: `Eliminar ${cfg.one}`, text: `Vas a eliminar "${it.name}". ${DELETE_EFFECT[kind](it.uses)}Esta acción no se puede deshacer.`, label: "Eliminar" }}>Eliminar</ActionButton>
            </div>
          </li>
        ))}
      </ul>
    );

  return (
    <>
      {embedded
        ? <Card title={cfg.title} actions={addButton}><p className="mb-4 text-sm text-graphite">{description}</p>{list}</Card>
        : <><PageHeader title={cfg.title} description={description} actions={addButton} />{list}</>}
      <ItemDialog key={dialog.key} kind={kind} item={dialog.item} open={dialog.open} onClose={() => setDialog((d) => ({ ...d, open: false }))} />
    </>
  );
}
