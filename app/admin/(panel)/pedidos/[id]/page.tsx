import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CopyButton } from "@/components/admin/ops/copy-button";
import { CancelOrder, ConfirmSale, NotesForm, OrderEdit, PaymentPanel, ShippingForm, StatusPanel } from "@/components/admin/ops/order-actions";
import { Facts, Notice, Thumb } from "@/components/admin/ops/ui";
import { Badge, Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { must } from "@/lib/action";
import { customerMessage, normalizePhone, orderSummary, todayAR } from "@/lib/admin/ops-utils";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/catalog";
import { MOVEMENT_LABEL, ORDER_FLOW, ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain";
import { formatARS, formatDate, formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";
import { whatsappUrl } from "@/lib/whatsapp";

export const metadata = { title: "Pedido" };

const SELECT = `*, customer_addresses(address,locality,postal_code),
  order_items(*, variant:product_variants(id,stock)),
  order_status_history(*, author:profiles(full_name,email)),
  inventory_movements(id,sku,type,quantity,stock_after,reason,created_at,author:profiles(full_name,email))` as const;
const label = (s: string | null) => (s ? ORDER_STATUS_LABEL[s as OrderStatus] ?? s : "");
const who = (p: { full_name: string; email: string | null } | null) => p?.full_name || p?.email || "";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const db = await sessionClient();
  const [row, settings] = await Promise.all([db.from("orders").select(SELECT).eq("id", id.data).maybeSingle().then(must), getSettings()]);
  if (!row) notFound();
  // Columnas calculadas por PostgreSQL: el generador de tipos las marca como anulables.
  const order = { ...row, total: row.total ?? 0 };

  const items = order.order_items.map((i) => ({ ...i, line_total: i.line_total ?? 0 })).sort((a, b) => a.sort_order - b.sort_order);
  const history = order.order_status_history.toSorted((a, b) => b.id - a.id);
  const moves = order.inventory_movements.toSorted((a, b) => b.id - a.id);
  const a = order.customer_addresses ?? { address: "", locality: "", postal_code: "" };
  const pending = order.status === "pending";
  const cancelled = order.status === "cancelled";
  const paid = order.payment_status === "paid";
  // La misma variante puede estar en más de una línea: se compara el total pedido.
  const asked = new Map<string, number>();
  for (const i of items) if (i.variant_id) asked.set(i.variant_id, (asked.get(i.variant_id) ?? 0) + i.quantity);
  const lacks = (i: (typeof items)[number]) => !i.variant || i.variant.stock < (asked.get(i.variant.id) ?? 0);
  const short = pending ? items.filter(lacks) : [];
  const phone = normalizePhone(order.customer_phone);
  const summary = orderSummary({ ...order, ...a, items });

  return (
    <>
      <PageHeader back={{ href: "/admin/pedidos", label: "Pedidos" }} title={`Pedido #${order.code}`} description={`Creado el ${formatDateTime(order.created_at)}`} actions={
        <>
          <CopyButton text={summary} done="Resumen copiado">Copiar resumen</CopyButton>
          {phone && <a href={whatsappUrl(phone, customerMessage(order, settings.brand_name))} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "outline", size: "sm", className: "min-h-11" })}><MessageCircle aria-hidden className="size-4" />Escribir al cliente</a>}
        </>
      } />
      <div className="mb-5 flex flex-wrap gap-2 [&>span]:ring-1 [&>span]:ring-line">
        <StatusBadge status={order.status} />
        <Badge tone={paid ? "ok" : "neutral"}>{paid ? "Pagado" : "Sin pago registrado"}</Badge>
        {order.is_demo && <Badge>Datos de demostración</Badge>}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
        <div className="grid min-w-0 gap-5">
          {pending && (
            <Card title="Confirmar la venta">
              <p className="mb-4 max-w-prose text-sm text-graphite">Acordá el pago y la entrega con el cliente. Al confirmar se descuenta el stock; hasta entonces el pedido no reserva unidades.</p>
              {short.length > 0 && <Notice tone="danger" className="mb-4">Falta stock para {short.length === 1 ? "un artículo" : `${short.length} artículos`}. Corregí el conteo en <Link href={`/admin/inventario?q=${encodeURIComponent(short[0]!.sku)}`}>Inventario</Link> o cancelá el pedido.</Notice>}
              <div className="flex flex-wrap gap-2">
                <ConfirmSale id={order.id} code={order.code} short={short.length > 0} lines={[...asked].map(([vid, qty]) => { const i = items.find((x) => x.variant_id === vid)!; return { id: vid, name: `${i.product_name} / ${i.color_name} / ${i.size_name}`, qty, stock: i.variant?.stock ?? 0 }; })} />
                <CancelOrder id={order.id} code={order.code} deducted={false} paid={paid} />
              </div>
            </Card>
          )}
          {!pending && !cancelled && (
            <Card title="Avance del pedido">
              <ol className="mb-3 grid grid-cols-5 gap-1 sm:mb-5" aria-label="Etapas">
                {ORDER_FLOW.map((s, i) => {
                  const at = ORDER_FLOW.indexOf(order.status as (typeof ORDER_FLOW)[number]);
                  return <li key={s} aria-current={i === at ? "step" : undefined} className={`border-t-4 pt-2 text-xs leading-tight ${i <= at ? "border-ink" : "border-line text-graphite"} ${i === at ? "font-bold" : ""}`}><span className="max-sm:sr-only">{ORDER_STATUS_LABEL[s]}</span></li>;
                })}
              </ol>
              <p aria-hidden className="mb-4 text-sm sm:hidden"><span className="font-bold">{label(order.status)}</span> <span className="text-graphite">Etapa {(ORDER_FLOW as readonly string[]).indexOf(order.status) + 1} de {ORDER_FLOW.length}</span></p>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPanel id={order.id} status={order.status} />
                <CancelOrder id={order.id} code={order.code} deducted={order.stock_deducted} paid={paid} />
              </div>
            </Card>
          )}
          {cancelled && (
            <Notice tone="danger">
              <p className="font-bold">Pedido cancelado{order.cancelled_at ? ` el ${formatDateTime(order.cancelled_at)}` : ""}</p>
              <p>Motivo: {order.cancel_reason}</p>
              {order.stock_deducted && <p>El stock no se restituyó. Si la mercadería volvió, sumala desde <Link href="/admin/inventario">Inventario</Link>.</p>}
              {paid && <p>Hay un pago registrado. Si devolviste el dinero, anulá el pago.</p>}
            </Notice>
          )}

          <Card title="Artículos">
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <Thumb src={i.image_url} />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-bold">{i.product_id ? <Link href={`/admin/productos/${i.product_id}`} className="hover:underline">{i.product_name}</Link> : i.product_name}</p>
                    <p>{[i.design_name && `Diseño ${i.design_name}`, i.color_name, `Talle ${i.size_name}`].filter(Boolean).join(" · ")}</p>
                    <p className="text-xs break-all text-graphite">{i.sku}</p>
                    {pending && (lacks(i)
                      ? <p className="mt-1"><Badge tone="danger">{i.variant ? `Pedido ${asked.get(i.variant.id)}, stock ${i.variant.stock}` : "La variante ya no existe"}</Badge></p>
                      : <p className="nums mt-1 text-xs text-ok">Stock actual: {i.variant!.stock}</p>)}
                  </div>
                  <div className="nums shrink-0 text-right text-sm"><p className="font-bold">{formatARS(i.line_total)}</p><p className="text-graphite">{i.quantity} x {formatARS(i.unit_price)}</p></div>
                </li>
              ))}
            </ul>
            <dl className="nums mt-4 grid gap-1 border-t border-line pt-4 text-sm [&>div]:flex [&>div]:justify-between [&>div]:gap-4">
              <div><dt className="text-graphite">Subtotal</dt><dd>{formatARS(order.subtotal)}</dd></div>
              {order.discount > 0 && <div><dt className="text-graphite">Descuento{order.coupon_code ? ` (cupón ${order.coupon_code})` : ""}</dt><dd>{formatARS(-order.discount)}</dd></div>}
              {order.shipping_cost > 0 && <div><dt className="text-graphite">Envío</dt><dd>{formatARS(order.shipping_cost)}</dd></div>}
              <div className="mt-1 text-base font-bold"><dt>Total</dt><dd>{formatARS(order.total)}</dd></div>
            </dl>
          </Card>

        </div>

        {/* En el celular, pago y entrega van antes que el historial. */}
        <div className="grid min-w-0 gap-5 max-lg:order-last">
          {moves.length > 0 && (
            <Card title="Movimientos de stock">
              <ul className="divide-y divide-line text-sm">
                {moves.map((m) => (
                  <li key={m.id} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <span className="min-w-0"><span className="font-medium">{MOVEMENT_LABEL[m.type] ?? m.type}</span> <span className="text-xs break-all text-graphite">{m.sku}</span><span className="nums block text-xs text-graphite">{formatDateTime(m.created_at)}{who(m.author) && ` · ${who(m.author)}`}</span></span>
                    <span className="nums shrink-0 text-right"><span className="font-bold">{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</span><span className="block text-xs text-graphite">Quedan {m.stock_after}</span></span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card title="Historial">
            <ol className="grid gap-4 border-l-2 border-line pl-4 text-sm">
              {history.map((h) => (
                <li key={h.id} className="relative">
                  <span aria-hidden className={`absolute top-1.5 -left-[1.4rem] size-2.5 rounded-full border-2 border-paper ${h.event === "status" ? "bg-ink" : "bg-field"}`} />
                  <p className="font-medium">{h.event === "status" ? (h.from_status ? `${label(h.from_status)} → ${label(h.to_status)}` : label(h.to_status)) : h.event === "payment" ? "Pago" : h.event === "edit" ? "Edición" : "Nota"}</p>
                  {h.note && <p className="break-words whitespace-pre-line">{h.event === "payment" ? h.note.replace(/\$(\d+)/, (_, n) => formatARS(Number(n))) : h.note}</p>}
                  <p className="nums text-xs text-graphite">{formatDateTime(h.created_at)}{who(h.author) && ` · ${who(h.author)}`}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="grid min-w-0 gap-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Card title="Pago">
            {paid && <div className="mb-4"><Facts items={[["Importe recibido", formatARS(order.paid_amount ?? 0)], ["Medio", order.payment_method], ["Fecha", order.paid_at ? formatDate(order.paid_at) : ""]]} /></div>}
            {paid && order.paid_amount !== order.total && <Notice tone="warn" className="mb-4">El importe recibido difiere del total en {formatARS(Math.abs(order.total - (order.paid_amount ?? 0)))}.</Notice>}
            {!paid && <p className="mb-4 text-sm text-graphite">{pending ? "Confirmá la venta antes de registrar el pago." : cancelled ? "Este pedido no tiene pagos registrados." : "Registralo cuando el dinero esté acreditado."}</p>}
            {(paid || (!pending && !cancelled)) && <PaymentPanel key={`${order.payment_status}${order.total}`} id={order.id} paid={paid} total={order.total} today={todayAR()} />}
          </Card>
          <Card title="Cliente y entrega" actions={<OrderEdit id={order.id} methods={settings.delivery_methods} values={{ customer_name: order.customer_name, customer_phone: order.customer_phone, delivery_method: order.delivery_method, ...a }} />}>
            <Facts items={[["Nombre", order.customer_name], ["Teléfono", order.customer_phone], ["Forma de entrega", order.delivery_method], ["Dirección", a.address], ["Localidad", [a.locality, a.postal_code && `CP ${a.postal_code}`].filter(Boolean).join(", ")], ...(order.customer_notes ? [["Observaciones del cliente", order.customer_notes] as [string, string]] : [])]} />
            {order.customer_phone && !phone && <p className="mt-3 text-sm text-warn">No pudimos armar el enlace de WhatsApp con este teléfono. Corregilo con código de área.</p>}
          </Card>
          <Card title="Envío">
            {order.shipped_at && <p className="nums mb-3 text-sm text-graphite">Enviado el {formatDateTime(order.shipped_at)}</p>}
            {order.delivered_at && <p className="nums mb-3 text-sm text-graphite">Entregado el {formatDateTime(order.delivered_at)}</p>}
            <ShippingForm id={order.id} values={{ shipping_carrier: order.shipping_carrier, tracking_code: order.tracking_code, shipping_cost: order.shipping_cost }} />
          </Card>
          <Card title="Notas internas"><NotesForm id={order.id} value={order.admin_notes} /></Card>
        </div>
      </div>
    </>
  );
}
