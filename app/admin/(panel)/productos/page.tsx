import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ProductRowActions } from "@/components/admin/catalog/product-actions";
import { Badge, EmptyState, PageHeader, Pagination, type Tone } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { listProducts, productOptions, PRODUCTS_PER_PAGE, type ProductRow } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";
import { PRODUCT_STATUS_LABEL } from "@/lib/domain";
import { formatARS } from "@/lib/format";

export const metadata: Metadata = { title: "Productos" };

const STATUS_TONE: Record<string, Tone> = { published: "ok", draft: "neutral", archived: "neutral" };
const COLUMNS = "lg:grid-cols-[3.5rem_minmax(0,1fr)_7rem_7rem_7rem] lg:gap-x-4";

function Price({ p }: { p: ProductRow }) {
  if (p.sale_price === null || p.sale === "expired") return <span className="font-semibold">{formatARS(p.price)}</span>;
  if (p.sale === "scheduled") return <span><span className="block font-semibold">{formatARS(p.price)}</span><span className="block text-xs text-graphite">Promo programada: {formatARS(p.sale_price)}</span></span>;
  return <span><span className="block font-semibold">{formatARS(p.sale_price)}</span><s className="block text-xs text-graphite"><span className="sr-only">Antes </span>{formatARS(p.price)}</s></span>;
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [staff, sp] = await Promise.all([requireStaff(), searchParams]);
  const one = (k: string) => (typeof sp[k] === "string" ? sp[k] : "").trim();
  const options = await productOptions();
  const q = one("q").slice(0, 80);
  const estado = Object.hasOwn(PRODUCT_STATUS_LABEL, one("estado")) ? one("estado") : "";
  const categoria = one("categoria") === "ninguna" || options.categories.some((c) => c.id === one("categoria")) ? one("categoria") : "";
  const stock = one("stock") === "agotado" || one("stock") === "bajo" ? (one("stock") as "agotado" | "bajo") : undefined;
  const page = Math.min(Math.max(1, Math.trunc(Number(one("pagina"))) || 1), 5000);
  const { items, total } = await listProducts({ q, status: estado, category: categoria, stock, page });
  const filtered = Boolean(q || estado || categoria || stock || page > 1);
  const admin = staff.role === "admin";
  const create = admin && <Link href="/admin/productos/nuevo" className={buttonClass()}>Nuevo producto</Link>;

  return (
    <>
      <PageHeader title="Productos" description={admin ? undefined : "Podés consultar el catálogo. Para modificarlo hace falta un administrador."} actions={create} />
      <form action="/admin/productos" className="mb-5 grid grid-cols-2 items-end gap-3 rounded-ui border border-line bg-paper p-4 lg:grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_auto]">
        <div className="col-span-2 lg:col-span-1"><Input key={`q${q}`} label="Buscar" type="search" name="q" defaultValue={q} placeholder="Nombre, diseño o SKU" /></div>
        <Select key={`e${estado}`} label="Estado" name="estado" defaultValue={estado}><option value="">Todos</option>{Object.entries(PRODUCT_STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
        <Select key={`c${categoria}`} label="Categoría" name="categoria" defaultValue={categoria}><option value="">Todas</option>{options.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="ninguna">Sin categoría</option></Select>
        <Select key={`s${stock}`} label="Stock" name="stock" defaultValue={stock ?? ""}><option value="">Todos</option><option value="agotado">Agotado</option><option value="bajo">Stock bajo</option></Select>
        <div className="flex flex-wrap gap-2 max-sm:has-[a]:col-span-2">
          <button className={buttonClass({ className: "flex-1" })}>Filtrar</button>
          {filtered && <Link href="/admin/productos" className={buttonClass({ variant: "ghost" })}>Limpiar</Link>}
        </div>
      </form>

      {items.length === 0 ? (
        filtered
          ? <EmptyState title="No hay productos con esos filtros" text="Probá con otra búsqueda o quitá algún filtro." action={<Link href="/admin/productos" className={buttonClass({ variant: "outline" })}>Limpiar filtros</Link>} />
          : <EmptyState title="Todavía no hay productos" text="Creá el primero: cargá sus datos, subí las fotos y armá las variantes." action={create} />
      ) : (
        <>
          <p className="nums mb-2 text-sm text-graphite">{total === 1 ? "1 producto" : `${total} productos`}</p>
          <div className="rounded-ui border border-line bg-paper">
            <div aria-hidden className={`hidden border-b border-line bg-mist px-4 py-3 text-sm font-semibold lg:grid ${COLUMNS} ${admin ? "xl:pr-79" : ""}`}><span className="col-span-2">Producto</span><span>Precio</span><span>Stock</span><span>Estado</span></div>
            <ul className="divide-y divide-line" aria-label="Productos">
              {items.map((p) => (
                <li key={p.id} className="px-4 py-3 xl:flex xl:items-center">
                  <div className={`grid min-w-0 flex-1 grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 ${COLUMNS}`}>
                    <div className="relative size-14 overflow-hidden rounded-ui bg-mist">{p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-cover" />}</div>
                    <div className="col-span-2 min-w-0 lg:col-span-1">
                      <Link href={`/admin/productos/${p.id}`} className="font-semibold break-words underline-offset-4 hover:underline">{p.name}</Link>
                      <p className="flex flex-wrap items-center gap-2 text-sm text-graphite">{p.category?.name ?? "Sin categoría"}{p.is_demo && <Badge tone="warn">Demo</Badge>}{p.is_upcoming && <Badge>Próximo</Badge>}</p>
                    </div>
                    <div className="nums col-span-1 text-sm max-lg:col-start-2"><Price p={p} /></div>
                    <div className="nums text-sm max-lg:text-right"><span className="block">{p.total} u.</span>
                      {p.variantCount === 0 ? <span className="text-xs text-graphite">Sin variantes activas</span> : p.soldOut ? <Badge tone="danger">Agotado</Badge> : p.low && <Badge tone="warn">Stock bajo</Badge>}</div>
                    <div className="max-lg:col-start-2"><Badge tone={STATUS_TONE[p.status]}>{PRODUCT_STATUS_LABEL[p.status as keyof typeof PRODUCT_STATUS_LABEL]}</Badge></div>
                  </div>
                  {admin && <div className="mt-2 xl:mt-0 xl:w-75"><ProductRowActions id={p.id} name={p.name} status={p.status} /></div>}
                </li>
              ))}
            </ul>
          </div>
          <Pagination page={page} pages={Math.ceil(total / PRODUCTS_PER_PAGE)} path="/admin/productos" params={{ q, estado, categoria, stock }} />
        </>
      )}
    </>
  );
}
