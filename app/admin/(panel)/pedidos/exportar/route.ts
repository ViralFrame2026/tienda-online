import { must } from "@/lib/action";
import { csvResponse, dayAfter, dayStart, isDay, orderSearchFilter } from "@/lib/admin/ops-utils";
import { getStaff } from "@/lib/auth";
import { ORDER_FLOW, ORDER_STATUS_LABEL, ORDER_STATUSES, type OrderStatus } from "@/lib/domain";
import { formatDate, formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";

const SELECT = "code,created_at,status,payment_status,payment_method,paid_amount,paid_at,customer_name,customer_phone,delivery_method,coupon_code,subtotal,discount,shipping_cost,total,is_demo,customer_addresses(locality),order_items(product_name,color_name,size_name,quantity)" as const;

/** Pedidos con los mismos filtros que la lista, para la planilla o el contador. */
export async function GET(request: Request) {
  if ((await getStaff())?.role !== "admin") return new Response("No autorizado", { status: 403 });
  const sp = new URL(request.url).searchParams;
  const get = (k: string) => (sp.get(k) ?? "").trim().slice(0, 80);
  const [estado, pago, desde, hasta, search] = [get("estado"), get("pago"), get("desde"), get("hasta"), orderSearchFilter(get("q"))];
  const db = await sessionClient();
  const query = (from: number) => {
    let b = db.from("orders").select(SELECT);
    if (estado === "ventas") b = b.in("status", [...ORDER_FLOW]);
    else if ((ORDER_STATUSES as readonly string[]).includes(estado)) b = b.eq("status", estado);
    if (search) b = b.or(search);
    if (["paid", "unpaid"].includes(pago)) b = b.eq("payment_status", pago);
    if (isDay(desde)) b = b.gte("created_at", dayStart(desde));
    if (isDay(hasta)) b = b.lt("created_at", dayAfter(hasta));
    return b.order("created_at", { ascending: false }).order("id").range(from, from + 499);
  };
  const head = ["Pedido", "Fecha", "Estado", "Pago", "Medio", "Importe recibido", "Fecha de pago", "Cliente", "Teléfono", "Localidad", "Entrega", "Artículos", "Unidades", "Subtotal", "Descuento", "Cupón", "Envío", "Total", "Demostración"];
  const rows: (string | number)[][] = [];
  for (;;) {
    const chunk = must(await query(rows.length)) ?? [];
    for (const o of chunk) rows.push([
      o.code, formatDateTime(o.created_at), ORDER_STATUS_LABEL[o.status as OrderStatus] ?? o.status, o.payment_status === "paid" ? "Pagado" : "Sin pago", o.payment_method, o.paid_amount ?? "", o.paid_at ? formatDate(o.paid_at) : "",
      o.customer_name, o.customer_phone, o.customer_addresses?.locality ?? "", o.delivery_method, o.order_items.map((i) => `${i.quantity} x ${i.product_name} ${i.color_name} ${i.size_name}`).join(", "),
      o.order_items.reduce((n, i) => n + i.quantity, 0), o.subtotal, o.discount, o.coupon_code ?? "", o.shipping_cost, o.total ?? 0, o.is_demo ? "Sí" : "",
    ]);
    if (chunk.length < 500) break;
  }
  return csvResponse("pedidos", [head, ...rows]);
}
