"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Markdown from "react-markdown";
import { createPage, updatePage, type PageInput } from "@/app/admin/(panel)/paginas/actions";
import { FormError, Notice } from "@/components/admin/ops/ui";
import { useRun } from "@/components/admin/ops/use-run";
import { Card } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Textarea } from "@/components/ui/field";
import { slugify } from "@/lib/format";

type Page = { slug: string; title: string; content: string; seo_description: string; sort_order: number; is_published: boolean };
const PROSE = "text-sm leading-relaxed [&>:first-child]:mt-0! [&>*+*]:mt-3 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-line [&_blockquote]:pl-3 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-5 [&_h3]:font-bold [&_li+li]:mt-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5";

export function PageEditor({ page, legal = false }: { page?: Page; legal?: boolean }) {
  const [v, setV] = useState({ title: page?.title ?? "", content: page?.content ?? "", seo_description: page?.seo_description ?? "", sort_order: String(page?.sort_order ?? 100), is_published: page?.is_published ?? true });
  const [slug, setSlug] = useState<string | null>(page?.slug ?? null); // null: se deriva del título
  const [preview, setPreview] = useState(false); // solo en pantallas chicas
  const [dirty, setDirty] = useState(false);
  const router = useRouter();
  const { pending, error, fields, run, reset } = useRun();
  const set = (patch: Partial<PageInput>) => { setV((o) => ({ ...o, ...patch })); setDirty(true); if (error) reset(); };
  const finalSlug = slug ?? slugify(v.title);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () => {
    if (page) run(() => updatePage(page.slug, v), { success: "Página guardada", onDone: () => setDirty(false) });
    else run(() => createPage(finalSlug, v), { success: "Página creada", onDone: (s) => { setDirty(false); router.push(`/admin/paginas/${s}`); } });
  };
  return (
    <form className="grid gap-5" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Título" value={v.title} onChange={(e) => set({ title: e.target.value })} required maxLength={120} error={fields.title} />
          {page ? <Input label="Orden en los listados" value={v.sort_order} onChange={(e) => set({ sort_order: e.target.value })} inputMode="numeric" error={fields.sort_order} hint="Primero las de número más bajo." />
            : <Input label="Dirección" value={finalSlug} onChange={(e) => { setSlug(e.target.value.toLowerCase()); set({}); }} required maxLength={100} error={fields.slug} hint={`Se va a ver en /${finalSlug || "direccion"}. Después no se puede cambiar.`} />}
          <div className="sm:col-span-2"><Textarea label="Descripción para buscadores" value={v.seo_description} onChange={(e) => set({ seo_description: e.target.value })} rows={2} maxLength={300} error={fields.seo_description} hint={`Es el texto que muestra Google. Ideal: hasta 155 caracteres. Van ${v.seo_description.length}.`} /></div>
        </div>
      </Card>
      <Card title="Contenido" actions={<Button variant="outline" size="sm" className="min-h-11 lg:hidden" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? "Seguir editando" : "Ver vista previa"}</Button>}>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className={preview ? "max-lg:hidden" : ""}><Textarea label="Texto" value={v.content} onChange={(e) => set({ content: e.target.value })} rows={22} maxLength={40_000} spellCheck className="font-mono text-sm" error={fields.content} hint="Formato: ## Subtítulo, **negrita**, - lista, [enlace](https://ejemplo.com). Dejá una línea en blanco entre párrafos." /></div>
          <div className={`min-w-0 ${preview ? "" : "max-lg:hidden"}`}>
            <p className="mb-1.5 text-sm font-semibold">Vista previa</p>
            <div className={`max-h-[36rem] min-h-40 overflow-y-auto rounded-ui border border-line p-4 break-words ${PROSE}`} tabIndex={0} role="region" aria-label="Vista previa">
              {v.content.trim() ? <Markdown>{v.content}</Markdown> : <p className="text-graphite">Escribí algo para ver cómo queda.</p>}
            </div>
          </div>
        </div>
      </Card>
      <Card>
        <Checkbox label="Publicada" checked={v.is_published} onChange={(e) => set({ is_published: e.target.checked })} hint="Si la destildás, deja de verse en la tienda." />
        {legal && !v.is_published && <Notice tone="warn" className="mt-2">Esta página informa condiciones que el comprador tiene que poder leer. Ocultala solo mientras la corregís.</Notice>}
        <div className="mt-4 grid gap-4">{!Object.keys(fields).length && <FormError>{error}</FormError>}{Object.keys(fields).length > 0 && <FormError>Revisá los campos marcados.</FormError>}
          <div className="flex items-center gap-3"><Button type="submit" pending={pending}>{page ? "Guardar cambios" : "Crear página"}</Button>{dirty && <span className="text-sm text-graphite">Hay cambios sin guardar</span>}</div></div>
      </Card>
    </form>
  );
}
