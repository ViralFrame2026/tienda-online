import { Download, Search } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LinkTabs } from "@/components/admin/ops/ui";
import { Badge, EmptyState, PageHeader, Pagination, StatusBadge, Table, Td } from "@/components/admin/ui";
import { Button, buttonClass } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { must } from "@/lib/action";
import { dayAfter, dayStart, isDay, orderSearchFilter, pageParam, param, withParams, type SearchParams } from "@/lib/admin/ops-utils";
import { requireStaff } from "@/lib/auth";
import { ORDER_FLOW, ORDER_STATUSES, type OrderStatus } from "@/lib/domain";
import { formatARS, formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";

export const metadata = { title: "Pedidos" };
const PATH = "/admin/pedidos";
const PER_PAGE = 25;
const TAB_LABEL: Record<OrderStatus, string> = { pending: "Pendientes", confirmed: "Confirmados", preparing: "En preparación", ready: "Listos", shipped: "Enviados", delivered: "Entregados", cancelled: "Cancelados" };

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const q = param(sp.q);
  const estado = param(sp.estado);
  const pago = ["paid", "unpaid"].includes(param(sp.pago)) ? param(sp.pago) : "";
  const desde = isDay(param(sp.desde)) ? param(sp.desde) : "";
  const hasta = isDay(param(sp.hasta)) ? param(sp.hasta) : "";
  const page = pageParam(sp.pagina);
  const status = (ORDER_STATUSES as readonly string[]).includes(estado) || estado === "ventas" ? estado : "";
  const params = { q, estado: status, pago, desde, hasta };
  const filtered = Boolean(q || pago || desde || hasta);

  const db = await sessionClient();
  const search = orderSearchFilter(q);
  const query = (columns: string, head: boolean, forStatus: string) => {
    let b = db.from("orders").select(columns as "id,code,status,payment_status,customer_name,customer_phone,total,created_at,is_demo,order_items(quantity)", { count: "exact", head });
    if (forStatus === "ventas") b = b.in("status", [...ORDER_FLOW]);
    else if (forStatus) b = b.eq("status", forStatus);
    if (search) b = b.or(search);
    if (pago) b = b.eq("payment_status", pago);
    if (desde) b = b.gte("created_at", dayStart(desde));
    if (hasta) b = b.lt("created_at", dayAfter(hasta));
    return b;
  };
  const [list, ...counts] = await Promise.all([
    query("id,code,status,payment_status,customer_name,customer_phone,total,created_at,is_demo,order_items(quantity)", false, status)
      .order("created_at", { ascending: false }).order("id").range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    ...["", "ventas", ...ORDER_STATUSES].map((s) => query("id", true, s)),
  ]);
  if (list.error?.code === "PGRST103" && page > 1) redirect(withParams(PATH, params));
  const orders = must(list) ?? [];
  const count = counts.map((c) => { must(c); return c.count ?? 0; });
  const total = list.count ?? 0;
  const tab = (key: string, label: string, n: number) => ({ href: withParams(PATH, { ...params, estado: key }), label, count: n, active: status === key });

  return (
    <>
      <PageHeader title="Pedidos" description="El stock se descuenta recién cuando confirmás la venta." actions={staff.role === "admin" && total > 0 && <a href={withParams(`${PATH}/exportar`, params)} download className={buttonClass({ variant: "outline" })}><Download aria-hidden className="size-4" />Exportar a Excel</a>} />
      <LinkTabs label="Pedidos por estado" tabs={[tab("", "Todos", count[0]!), ...ORDER_STATUSES.map((s, i) => tab(s, TAB_LABEL[s], count[i + 2]!)).toSpliced(1, 0, tab("ventas", "Ventas confirmadas", count[1]!))]} />
      <form action={PATH} role="search" className="mb-5 grid grid-cols-2 items-end gap-3 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_auto]">
        {status && <input type="hidden" name="estado" value={status} />}
        <div className="col-span-2 lg:col-span-1"><Input key={q} label="Buscar" name="q" type="search" defaultValue={q} maxLength={80} placeholder="Código, nombre o teléfono" /></div>
        <div className="col-span-2 sm:col-span-1"><Select key={pago} label="Pago" name="pago" defaultValue={pago}><option value="">Todos</option><option value="unpaid">Sin pago</option><option value="paid">Pagado</option></Select></div>
        <div className="min-w-0 max-sm:order-1"><Input key={desde} label="Desde" name="desde" type="date" defaultValue={desde} /></div>
        <div className="min-w-0 max-sm:order-1"><Input key={hasta} label="Hasta" name="hasta" type="date" defaultValue={hasta} /></div>
        <div className="flex gap-2 max-sm:order-2 max-sm:col-span-2">
          <Button type="submit"><Search aria-hidden className="size-4" />Filtrar</Button>
          {filtered && <Link href={withParams(PATH, { estado: status })} className={buttonClass({ variant: "ghost" })}>Limpiar</Link>}
        </div>
      </form>
      {orders.length === 0 ? (
        filtered || status
          ? <EmptyState title="No hay pedidos con estos filtros" text="Probá con otro estado, otra fecha o parte del nombre." action={<Link href={PATH} className={buttonClass({ variant: "outline" })}>Ver todos los pedidos</Link>} />
          : <EmptyState title="Todavía no hay pedidos" text="Cuando alguien arme un pedido en la tienda va a aparecer acá, pendiente de que lo confirmes." />
      ) : (
        <>
          <ul className="grid gap-2 md:hidden">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`${PATH}/${o.id}`} className="grid gap-2 rounded-ui border border-line bg-paper p-4">
                  <span className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="block font-bold">#{o.code}</span><span className="block truncate text-sm">{o.customer_name || "Sin nombre"}</span></span><span className="nums shrink-0 font-bold">{formatARS(o.total ?? 0)}</span></span>
                  <span className="flex flex-wrap items-center gap-2"><StatusBadge status={o.status} />{o.payment_status === "paid" && <Badge tone="ok">Pagado</Badge>}{o.is_demo && <Badge>Demo</Badge>}</span>
                  <span className="nums text-xs text-graphite">{formatDateTime(o.created_at)} · {units(o.order_items)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table label="Pedidos" head={["Pedido", "Cliente", "Estado", "Pago", "Artículos", <span key="t" className="block text-right">Total</span>]}>
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-mist/60">
                  <Td><Link href={`${PATH}/${o.id}`} className="font-bold underline underline-offset-4">#{o.code}</Link>{o.is_demo && <span className="ml-2"><Badge>Demo</Badge></span>}<span className="nums block text-xs whitespace-nowrap text-graphite">{formatDateTime(o.created_at)}</span></Td>
                  <Td className="max-w-56"><span className="block truncate font-medium">{o.customer_name || <span className="font-normal text-graphite">Sin nombre</span>}</span><span className="nums block truncate text-xs text-graphite">{o.customer_phone}</span></Td>
                  <Td><StatusBadge status={o.status} /></Td>
                  <Td>{o.payment_status === "paid" ? <Badge tone="ok">Pagado</Badge> : <span className="text-graphite">Sin pago</span>}</Td>
                  <Td className="nums whitespace-nowrap">{units(o.order_items)}</Td>
                  <Td className="nums text-right font-bold">{formatARS(o.total ?? 0)}</Td>
                </tr>
              ))}
            </Table>
          </div>
          <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} params={params} path={PATH} />
        </>
      )}
    </>
  );
}

function units(items: { quantity: number }[]) {
  const n = items.reduce((t, i) => t + i.quantity, 0);
  return `${n} ${n === 1 ? "unidad" : "unidades"}`;
}
