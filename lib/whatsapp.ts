import { formatARS } from "@/lib/format";

export type MessageItem = { product_name: string; design_name: string; color_name: string; size_name: string; unit_price: number; quantity: number; line_total: number };
export type MessageOrder = {
  code: string; items: MessageItem[]; subtotal: number; discount: number; coupon_code: string | null; total: number; shipping_cost?: number;
  customer_name: string; locality: string; postal_code: string; address: string; delivery_method: string; customer_notes: string;
};

/** wa.me recibe el texto en la URL; por encima de esto algunos navegadores la cortan. */
export const MAX_ENCODED_LENGTH = 6000;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const orFill = (s: string, fallback = "[Completar]") => clean(s) || fallback;

function itemBlock(i: MessageItem): string {
  return [
    `* Producto: ${i.product_name}`,
    ...(i.design_name ? [`* Diseño: ${i.design_name}`] : []),
    `* Color: ${i.color_name}`,
    `* Talle: ${i.size_name}`,
    `* Cantidad: ${i.quantity}`,
    `* Precio unitario: ${formatARS(i.unit_price)}`,
    `* Subtotal: ${formatARS(i.line_total)}`,
  ].join("\n");
}
const itemLine = (i: MessageItem) =>
  `* ${i.quantity} x ${i.product_name} - ${i.color_name} - ${i.size_name}: ${formatARS(i.line_total)}`;

function compose(o: MessageOrder, items: string, greeting: string, closing: string): string {
  const totals = [
    ...(o.discount > 0 ? [`SUBTOTAL: ${formatARS(o.subtotal)}`, `DESCUENTO${o.coupon_code ? ` (${o.coupon_code})` : ""}: -${formatARS(o.discount)}`] : []),
    ...(o.shipping_cost ? [`ENVÍO: ${formatARS(o.shipping_cost)}`] : []),
    `TOTAL: ${formatARS(o.total)}`,
  ].join("\n");
  return [
    greeting,
    `PEDIDO: #${o.code}`,
    `PRODUCTOS:\n\n${items}`,
    totals,
    `Nombre:\n${orFill(o.customer_name)}`,
    `Localidad:\n${orFill(o.locality)}`,
    `Código postal:\n${orFill(o.postal_code)}`,
    `Dirección:\n${orFill(o.address)}`,
    `Método de entrega:\n${orFill(o.delivery_method, "[A coordinar]")}`,
    ...(clean(o.customer_notes) ? [`Observaciones:\n${clean(o.customer_notes)}`] : []),
    closing,
  ].filter(Boolean).join("\n\n");
}

/** Carritos grandes: pasa a una línea por artículo y, si aún no entra, remite al número de pedido. */
export function buildOrderMessage(o: MessageOrder, copy: { greeting: string; closing: string }): string {
  const fits = (m: string) => encodeURIComponent(m).length <= MAX_ENCODED_LENGTH;
  const full = compose(o, o.items.map(itemBlock).join("\n\n"), copy.greeting, copy.closing);
  if (fits(full)) return full;
  const compact = compose(o, o.items.map(itemLine).join("\n"), copy.greeting, copy.closing);
  if (fits(compact)) return compact;
  const units = o.items.reduce((n, i) => n + i.quantity, 0);
  return compose(o, `* ${units} artículos en ${o.items.length} líneas. El detalle completo está registrado en el pedido.`, copy.greeting, copy.closing);
}

export function whatsappUrl(number: string, text: string): string {
  const digits = number.replace(/\D/g, "");
  if (!/^[1-9]\d{9,14}$/.test(digits)) throw new Error("Número de WhatsApp inválido");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const productInquiry = (p: { name: string; url: string; color?: string; size?: string }) =>
  `Hola! Quiero consultar por ${p.name}${p.color ? `, color ${p.color}` : ""}${p.size ? `, talle ${p.size}` : ""}.\n${p.url}`;
