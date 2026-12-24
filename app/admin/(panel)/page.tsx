import { ChevronRight, KeyRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SalesChart, type SalesDay } from "@/components/admin/ops/sales-chart";
import { LoadingPanel, Notice } from "@/components/admin/ops/ui";
import { Badge, Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { must } from "@/lib/action";
import { param, type SearchParams } from "@/lib/admin/ops-utils";
import { requireStaff } from "@/lib/auth";
import { formatARS, formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";

type Dashboard = {
  orders_by_status: Record<string, number>;
  confirmed_sales_count: number; confirmed_sales_total: number; revenue_registered: number;
  products_published: number; products_out_of_stock: number; low_stock_count: number;
  low_stock: { variant_id: string; sku: string; stock: number; product_id: string; product: string; color: string; size: string }[];
  recent_orders: { id: string; code: string; status: string; payment_status: string; customer_name: string; total: number; created_at: string; is_demo: boolean }[];
  top_products: { id: string; name: string; sold_count: number }[];
  sales_by_day: SalesDay[];
  has_demo: boolean;
};

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireStaff();
  const denied = param((await searchParams).denegado) === "1";
  return (
    <>
      <PageHeader title="Resumen" description={`Hola, ${staff.name}.`} actions={<Link href="/admin/usuarios/mi-cuenta" className={buttonClass({ variant: "outline" })}><KeyRound aria-hidden className="size-4" />Mi contraseña</Link>} />
      {denied && <div role="alert"><Notice tone="danger" className="mb-5">No tenés permiso para entrar a esa sección. Si la necesitás, pedile acceso a un administrador.</Notice></div>}
      <Suspense fallback={<LoadingPanel />}><Summary admin={staff.role === "admin"} /></Suspense>
    </>
  );
}

function Stat({ href, label, value, detail, alert }: { href: string; label: string; value: string | number; detail?: string; alert?: boolean }) {
  return (
    <Link href={href} className="group grid content-start gap-0.5 bg-paper p-4 hover:bg-mist">
      <span className="text-sm text-graphite">{label}</span>
      <span className={`text-2xl font-bold tracking-tight ${alert ? "text-danger" : ""}`}>{value}</span>
      {detail && <span className="text-xs text-graphite">{detail}</span>}
    </Link>
  );
}

async function Summary({ admin }: { admin: boolean }) {
  const d = must(await (await sessionClient()).rpc("admin_dashboard")) as unknown as Dashboard;
  const n = (s: string) => d.orders_by_status[s] ?? 0;
  const more = (href: string, text: string) => <Link href={href} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline">{text}<ChevronRight aria-hidden className="size-4" /></Link>;
  return (
    <div className="grid gap-5">
      {d.has_demo && <Notice>Hay productos de demostración cargados. Sus pedidos aparecen en la lista, pero no suman en ventas ni ingresos. {admin ? <Link href="/admin/configuracion#demo">Ocultalos o borralos</Link> : "Un administrador puede borrarlos"} antes de empezar a vender.</Notice>}

      {n("pending") > 0 && (
        <Link href="/admin/pedidos?estado=pending" className="flex items-center justify-between gap-4 rounded-ui bg-ink px-5 py-4 text-on-ink">
          <span><span className="block font-bold">{n("pending") === 1 ? "1 pedido espera confirmación" : `${n("pending")} pedidos esperan confirmación`}</span><span className="block text-sm opacity-80">No cuentan como venta ni reservan stock hasta que los confirmes.</span></span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-px overflow-hidden rounded-ui border border-line bg-line lg:grid-cols-4">
        <Stat href="/admin/pedidos?estado=ventas" label="Ventas confirmadas" value={formatARS(d.confirmed_sales_total)} detail={`${d.confirmed_sales_count} ${d.confirmed_sales_count === 1 ? "venta" : "ventas"}`} />
        <Stat href="/admin/pedidos?estado=ventas&pago=paid" label="Ingresos registrados" value={formatARS(d.revenue_registered)} detail="Solo pagos recibidos" />
        <Stat href="/admin/pedidos?estado=pending" label="Pendientes" value={n("pending")} detail="Sin confirmar" />
        <Stat href="/admin/pedidos?estado=preparing" label="En preparación" value={n("preparing")} detail={n("confirmed") ? `Más ${n("confirmed")} sin empezar` : undefined} />
        <Stat href="/admin/pedidos?estado=shipped" label="Enviados" value={n("shipped")} detail="En camino" />
        <Stat href="/admin/productos?estado=published" label="Productos publicados" value={d.products_published} />
        <Stat href="/admin/inventario?filtro=productos-agotados" label="Productos agotados" value={d.products_out_of_stock} alert={d.products_out_of_stock > 0} />
        <Stat href="/admin/inventario?filtro=bajo" label="Variantes con stock bajo" value={d.low_stock_count} detail="Incluye las que están en cero" />
      </section>

      <Card title="Ventas confirmadas, últimos 30 días"><SalesChart days={d.sales_by_day} /></Card>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card title="Últimos pedidos" actions={more("/admin/pedidos", "Ver todos")}>
          {d.recent_orders.length === 0 ? <p className="text-sm text-graphite">Todavía no hay pedidos.</p> : (
            <ul className="-my-1 divide-y divide-line text-sm">
              {d.recent_orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/pedidos/${o.id}`} className="flex items-start justify-between gap-3 py-3 hover:bg-mist">
                    <span className="grid min-w-0 gap-1"><span className="truncate"><span className="font-bold">#{o.code}</span> {o.customer_name || <span className="text-graphite">Sin nombre</span>}</span><span className="flex flex-wrap gap-1.5"><StatusBadge status={o.status} />{o.payment_status === "paid" && <Badge tone="ok">Pagado</Badge>}{o.is_demo && <Badge>Demo</Badge>}</span></span>
                    <span className="nums shrink-0 text-right"><span className="block font-bold">{formatARS(o.total)}</span><span className="text-xs text-graphite">{formatDateTime(o.created_at)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="grid min-w-0 gap-5">
          <Card title="Stock bajo" actions={d.low_stock_count > 0 && more("/admin/inventario?filtro=bajo", "Reponer")}>
            {d.low_stock.length === 0 ? <p className="text-sm text-graphite">Ninguna variante publicada tiene stock bajo.</p> : (
              <ul className="-my-1 divide-y divide-line text-sm">
                {d.low_stock.slice(0, 8).map((v) => (
                  <li key={v.variant_id}><Link href={`/admin/inventario?q=${encodeURIComponent(v.sku)}`} className="flex items-center justify-between gap-3 py-2 hover:bg-mist"><span className="min-w-0 truncate">{v.product} <span className="text-graphite">{v.color} / {v.size}</span></span>{v.stock === 0 ? <Badge tone="danger">Sin stock</Badge> : <span className="nums font-bold">{v.stock}</span>}</Link></li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Más vendidos">
            {d.top_products.length === 0 ? <p className="text-sm text-graphite">Se completa con las ventas confirmadas.</p> : (
              <ol className="-my-1 divide-y divide-line text-sm">
                {d.top_products.map((p) => <li key={p.id}><Link href={`/admin/productos/${p.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-mist"><span className="min-w-0 truncate">{p.name}</span><span className="nums shrink-0 text-graphite"><span className="font-bold text-ink">{p.sold_count}</span> {p.sold_count === 1 ? "unidad" : "unidades"}</span></Link></li>)}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
