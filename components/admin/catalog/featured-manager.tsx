"use client";
import Image from "next/image";
import { useState } from "react";
import { FlagSwitch } from "@/components/admin/catalog/parts";
import { Badge, Card, EmptyState } from "@/components/admin/ui";
import { Checkbox, Input } from "@/components/ui/field";
import { slugify } from "@/lib/format";

type Product = { id: string; name: string; status: string; is_featured: boolean; is_new: boolean; image: string | null };
type Collection = { id: string; name: string; image_url: string | null; is_visible: boolean; is_featured: boolean };

const Thumb = ({ url }: { url: string | null }) => <div className="relative size-12 shrink-0 overflow-hidden rounded-ui bg-mist">{url && <Image src={url} alt="" fill sizes="48px" className="object-cover" />}</div>;

export function FeaturedManager({ products, collections }: { products: Product[]; collections: Collection[] }) {
  const [q, setQ] = useState("");
  const [onlyMarked, setOnlyMarked] = useState(false);
  const shown = products.filter((p) => slugify(p.name).includes(slugify(q)) && (!onlyMarked || p.is_featured || p.is_new));
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <Card title="Productos" actions={<span className="nums text-right text-sm text-graphite">{count(products.filter((p) => p.is_featured).length, "destacado", "destacados")}, {count(products.filter((p) => p.is_new).length, "nuevo", "nuevos")}</span>}>
        {products.length === 0 ? <EmptyState title="Todavía no hay productos" text="Cuando cargues productos vas a poder destacarlos desde acá." /> : <>
          <div className="mb-3 grid gap-x-5 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <Input label="Buscar producto" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
            <Checkbox label="Solo los marcados" checked={onlyMarked} onChange={(e) => setOnlyMarked(e.target.checked)} />
          </div>
          {shown.length === 0 ? <p className="border-t border-line py-6 text-sm text-graphite">Ningún producto coincide.</p> : (
            <ul className="divide-y divide-line border-t border-line" aria-label="Productos">
              {shown.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-x-3 py-3 sm:flex-nowrap">
                  <Thumb url={p.image} />
                  <p className="flex min-w-0 flex-1 flex-wrap items-center gap-2 font-semibold"><span className="break-words">{p.name}</span>{p.status === "draft" && <Badge>Borrador</Badge>}</p>
                  <div className="flex w-full justify-end gap-5 sm:w-auto"><FlagSwitch table="products" id={p.id} column="is_featured" value={p.is_featured} label="Destacado" name={p.name} /><FlagSwitch table="products" id={p.id} column="is_new" value={p.is_new} label="Nuevo" name={p.name} /></div>
                </li>
              ))}
            </ul>
          )}
        </>}
      </Card>
      <Card title="Colecciones">
        {collections.length === 0 ? <EmptyState title="Todavía no hay colecciones" /> : (
          <ul className="divide-y divide-line" aria-label="Colecciones">
            {collections.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Thumb url={c.image_url} />
                <p className="flex min-w-0 flex-1 flex-wrap items-center gap-2 font-semibold"><span className="break-words">{c.name}</span>{!c.is_visible && <Badge>Oculta</Badge>}</p>
                <FlagSwitch table="collections" id={c.id} column="is_featured" value={c.is_featured} label="Destacada" name={c.name} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
