import { Download, Search } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdjustStock } from "@/components/admin/ops/adjust-stock";
import { LinkTabs } from "@/components/admin/ops/ui";
import { Badge, EmptyState, PageHeader, Pagination, Table, Td } from "@/components/admin/ui";
import { Button, buttonClass } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { must } from "@/lib/action";
import { allVariants, filterVariants, isLow, isStockFilter, STOCK_FILTERS, type StockFilter, type StockRow } from "@/lib/admin/ops-inventory";
import { pageParam, param, searchRegex, withParams, type SearchParams } from "@/lib/admin/ops-utils";
import { requireStaff } from "@/lib/auth";
import { MOVEMENT_LABEL, PRODUCT_STATUS_LABEL } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";

export const metadata = { title: "Inventario" };
const PATH = "/admin/inventario";
const PER_PAGE = 50;

export default async function InventoryPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const moves = param(sp.vista) === "movimientos";
  const q = param(sp.q);
  return (
    <>
      <PageHeader title="Inventario" description="Stock por color y talle. Cada cambio queda registrado con motivo, fecha y usuario." />
      <LinkTabs label="Vistas de inventario" tabs={[{ href: PATH, label: "Stock", active: !moves }, { href: `${PATH}?vista=movimientos`, label: "Movimientos", active: moves }]} />
      {moves ? <Movements q={q} tipo={param(sp.tipo)} page={pageParam(sp.pagina)} /> : <Stock q={q} filtro={param(sp.filtro)} page={pageParam(sp.pagina)} />}
    </>
  );
}

function StockLevel({ v }: { v: StockRow }) {
  if (v.stock === 0) return <Badge tone="danger">Sin stock</Badge>;
  return isLow(v) ? <Badge tone="warn">Stock bajo</Badge> : null;
}
function ProductState({ v }: { v: StockRow }) {
  return (
    <>
      {!v.is_active && <Badge>Inactiva</Badge>}
      {v.product.status !== "published" && <Badge>{PRODUCT_STATUS_LABEL[v.product.status as keyof typeof PRODUCT_STATUS_LABEL] ?? v.product.status}</Badge>}
      {v.product.is_upcoming && <Badge>Próximamente</Badge>}
      {v.product.is_demo && <Badge>Demo</Badge>}
    </>
  );
}

async function Stock({ q, filtro, page }: { q: string; filtro: string; page: number }) {
  const all = await allVariants(await sessionClient());
  const filter = isStockFilter(filtro) ? filtro : "";
  const rows = filterVariants(all, filter, q);
  const pages = Math.ceil(rows.length / PER_PAGE);
  const current = Math.min(page, Math.max(1, pages));
  const shown = rows.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const params = { q, filtro: filter };
  const chip = (key: StockFilter | "", label: string) => (
    <Link key={key} href={withParams(PATH, { q, filtro: key })} aria-current={filter === key ? "true" : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-ui border px-3 text-sm font-semibold ${filter === key ? "border-ink bg-ink text-on-ink" : "border-line bg-paper hover:bg-mist"}`}>
      {label}<span className="nums text-xs opacity-75">{filterVariants(all, key, q).length}</span>
    </Link>
  );
  const name = (v: StockRow) => `${v.product.name} / ${v.color.name} / ${v.size.name}`;
  return (
    <>
      <form action={PATH} role="search" className="mb-3 flex flex-wrap items-end gap-2">
        {filter && <input type="hidden" name="filtro" value={filter} />}
        <div className="min-w-0 flex-1 basis-64"><Input key={q} label="Buscar" name="q" type="search" defaultValue={q} maxLength={80} placeholder="SKU, producto, color o talle" /></div>
        <Button type="submit"><Search aria-hidden className="size-4" />Buscar</Button>
        {/* Descarga directa: no pasa por el enrutador */}
        <a href={withParams(`${PATH}/exportar`, params)} download className={buttonClass({ variant: "outline" })}><Download aria-hidden className="size-4" />Exportar CSV</a>
      </form>
      <div className="mb-4 flex flex-wrap gap-2">{chip("", "Todas")}{(Object.keys(STOCK_FILTERS) as StockFilter[]).map((k) => chip(k, STOCK_FILTERS[k]))}</div>
      {rows.length === 0 ? (
        all.length === 0 ? <EmptyState title="Todavía no hay variantes" text="Cargá un producto con sus colores y talles para empezar a llevar el stock." action={<Link href="/admin/productos" className={buttonClass({ variant: "outline" })}>Ir a productos</Link>} />
          : <EmptyState title="No hay variantes con estos filtros" action={<Link href={PATH} className={buttonClass({ variant: "outline" })}>Ver todo el stock</Link>} />
      ) : (
        <>
          <ul className="grid gap-2 md:hidden">
            {shown.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 rounded-ui border border-line bg-paper p-4">
                <div className="min-w-0 text-sm">
                  <p className="font-bold">{v.product.name}</p>
                  <p>{v.color.name} · Talle {v.size.name}</p>
                  <p className="text-xs break-all text-graphite">{v.sku}</p>
                  <p className="mt-1.5 flex flex-wrap gap-1.5"><StockLevel v={v} /><ProductState v={v} /></p>
                </div>
                <div className="grid shrink-0 justify-items-end gap-2"><span className="nums text-xl font-bold" aria-label={`Stock: ${v.stock}`}>{v.stock}</span><AdjustStock id={v.id} sku={v.sku} name={name(v)} stock={v.stock} /></div>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table label="Stock por variante" head={["Producto", "Color", "Talle", "SKU", <span key="s" className="block text-right">Stock</span>, "Estado", <span key="a" className="sr-only">Acciones</span>]}>
              {shown.map((v) => (
                <tr key={v.id} className="hover:bg-mist/60">
                  <Td className="font-medium"><Link href={`/admin/productos/${v.product.id}`} className="hover:underline">{v.product.name}</Link></Td>
                  <Td><span className="flex items-center gap-2 whitespace-nowrap"><span aria-hidden className="size-3.5 rounded-full border border-field" style={{ background: v.color.hex }} />{v.color.name}</span></Td>
                  <Td>{v.size.name}</Td>
                  <Td className="text-xs text-graphite">{v.sku}</Td>
                  <Td className="nums text-right text-base font-bold">{v.stock}</Td>
                  <Td><span className="flex flex-wrap gap-1.5"><StockLevel v={v} /><ProductState v={v} /></span></Td>
                  <Td className="text-right"><span className="inline-block text-left"><AdjustStock id={v.id} sku={v.sku} name={name(v)} stock={v.stock} /></span></Td>
                </tr>
              ))}
            </Table>
          </div>
          <Pagination page={current} pages={pages} params={params} path={PATH} />
        </>
      )}
    </>
  );
}

async function Movements({ q, tipo, page }: { q: string; tipo: string; page: number }) {
  const db = await sessionClient();
  const type = Object.hasOwn(MOVEMENT_LABEL, tipo) ? tipo : "";
  const params = { vista: "movimientos", q, tipo: type };
  let b = db.from("inventory_movements").select("id,sku,type,quantity,stock_after,reason,created_at,order:orders(id,code),author:profiles(full_name,email)", { count: "exact" });
  if (type) b = b.eq("type", type);
  const rx = searchRegex(q);
  if (rx) b = b.filter("sku", "imatch", rx);
  const res = await b.order("id", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1);
  if (res.error?.code === "PGRST103" && page > 1) redirect(withParams(PATH, params));
  const rows = must(res) ?? [];
  return (
    <>
      <form action={PATH} role="search" className="mb-4 flex flex-wrap items-end gap-2">
        <input type="hidden" name="vista" value="movimientos" />
        <div className="min-w-0 flex-1 basis-56"><Input key={q} label="SKU" name="q" type="search" defaultValue={q} maxLength={80} /></div>
        <div className="min-w-0 flex-1 basis-40"><Select key={type} label="Tipo" name="tipo" defaultValue={type}><option value="">Todos</option>{Object.entries(MOVEMENT_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></div>
        <Button type="submit"><Search aria-hidden className="size-4" />Filtrar</Button>
        {(q || type) && <Link href={`${PATH}?vista=movimientos`} className={buttonClass({ variant: "ghost" })}>Limpiar</Link>}
      </form>
      {rows.length === 0 ? <EmptyState title="No hay movimientos" text={q || type ? "Probá con otro SKU u otro tipo." : "Cada venta, ingreso o ajuste de stock va a quedar registrado acá."} /> : (
        <>
          <ul className="grid gap-2 text-sm md:hidden">
            {rows.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-4 rounded-ui border border-line bg-paper p-4">
                <div className="min-w-0">
                  <p><span className="font-bold">{MOVEMENT_LABEL[m.type] ?? m.type}</span> <span className="text-xs break-all text-graphite">{m.sku}</span></p>
                  <p className="break-words">{m.order ? <Link href={`/admin/pedidos/${m.order.id}`} className="underline underline-offset-4">{m.type === "sale" ? "Pedido" : `${m.reason}, pedido`} #{m.order.code}</Link> : m.reason}</p>
                  <p className="nums text-xs text-graphite">{formatDateTime(m.created_at)} · {m.author?.full_name || m.author?.email || "Sistema"}</p>
                </div>
                <div className="nums shrink-0 text-right"><p className="text-lg font-bold">{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</p><p className="text-xs text-graphite">Quedan {m.stock_after}</p></div>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
          <Table label="Movimientos de stock" head={["Fecha", "SKU", "Tipo", <span key="c" className="block text-right">Cantidad</span>, <span key="s" className="block text-right">Resultado</span>, "Motivo", "Pedido", "Usuario"]}>
            {rows.map((m) => (
              <tr key={m.id}>
                <Td className="nums whitespace-nowrap">{formatDateTime(m.created_at)}</Td>
                <Td className="text-xs whitespace-nowrap">{m.sku}</Td>
                <Td>{MOVEMENT_LABEL[m.type] ?? m.type}</Td>
                <Td className="nums text-right font-bold">{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</Td>
                <Td className="nums text-right">{m.stock_after}</Td>
                <Td className="min-w-48 break-words">{m.reason}</Td>
                <Td>{m.order && <Link href={`/admin/pedidos/${m.order.id}`} className="font-semibold whitespace-nowrap underline underline-offset-4">#{m.order.code}</Link>}</Td>
                <Td className="max-w-40 truncate">{m.author?.full_name || m.author?.email || <span className="text-graphite">Sistema</span>}</Td>
              </tr>
            ))}
          </Table>
          </div>
          <Pagination page={page} pages={Math.ceil((res.count ?? 0) / PER_PAGE)} params={params} path={PATH} />
        </>
      )}
    </>
  );
}
