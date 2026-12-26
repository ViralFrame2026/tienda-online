// Utilidades puras del panel de operación. Sirven en el servidor y en el navegador.
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain";
import { formatARS } from "@/lib/format";

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
/** Primer valor de un parámetro de URL, recortado. */
export const param = (v: string | string[] | undefined, max = 80) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, max) ?? "";
export const pageParam = (v: string | string[] | undefined) => Math.min(Math.max(1, Number.parseInt(param(v), 10) || 1), 100_000);

/** Arma "ruta?a=1&b=2" sin los parámetros vacíos. */
export function withParams(path: string, params: Record<string, string | undefined>): string {
  const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1]))).toString();
  return q ? `${path}?${q}` : path;
}

// ───────── Búsqueda ─────────
export const plain = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const CLASSES: Record<string, string> = { a: "[aáàäâãAÁÀÄÂÃ]", e: "[eéèëêEÉÈËÊ]", i: "[iíìïîIÍÌÏÎ]", o: "[oóòöôõOÓÒÖÔÕ]", u: "[uúùüûUÚÙÜÛ]", n: "[nñNÑ]", c: "[cçCÇ]" };
/** Texto del usuario → expresión regular literal que ignora tildes. Ningún carácter conserva significado especial. */
export const searchRegex = (text: string) =>
  [...plain(text)].map((ch) => CLASSES[ch] ?? (/[a-z0-9 ]/.test(ch) ? ch : /[\p{Cc}\p{Cs}]/u.test(ch) ? "" : /[^\x00-\x7f]/.test(ch) ? ch : `\\${ch}`)).join("");
/** Valor entre comillas para .or() de PostgREST: comas, puntos y paréntesis quedan como texto. */
export const orValue = (v: string) => `"${v.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/** Filtro .or() para buscar pedidos por código, cliente o teléfono (con cualquier separador). */
export function orderSearchFilter(q: string): string | null {
  const text = q.replace(/^#/, "").replace(/\s+/g, " ").trim();
  const rx = searchRegex(text);
  if (!rx) return null;
  const parts = [`code.imatch.${orValue(rx)}`, `customer_name.imatch.${orValue(rx)}`, `customer_phone.imatch.${orValue(rx)}`];
  const digits = text.replace(/\D/g, "");
  if (digits.length >= 4 && /^[\d\s()+.-]+$/.test(text)) parts.push(`customer_phone.imatch.${orValue([...digits].join("[^0-9]*"))}`);
  return parts.join(",");
}

// ───────── Fechas (Argentina no usa horario de verano: UTC-3 fijo) ─────────
export const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
export const dayStart = (d: string) => `${d}T00:00:00-03:00`;
export const dayAfter = (d: string) => dayStart(new Date(Date.parse(d) + 86_400_000).toISOString().slice(0, 10));
export const todayAR = () => new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);

/** "$25.000", "25000" → 25000. Devuelve NaN si no es un importe entero en pesos. */
export function parseARS(text: string): number {
  const t = text.replace(/[$\s]/g, "").replace(/,0{1,2}$/, "");
  return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(t) ? Number(t.replace(/\./g, "")) : NaN;
}

// ───────── Teléfonos ─────────
/**
 * Lleva un teléfono escrito a mano al formato de wa.me (solo dígitos). Entiende las formas argentinas usuales:
 * +54 9 11 5591-2747, 011 15 5591-2747, 0351 15 555-1234, 11 5591 2747. Sin código de área se asume 11 (AMBA).
 * Devuelve null si no se puede saber a qué número escribir.
 */
export function normalizePhone(raw: string): string | null {
  const international = raw.trim().startsWith("+") || /^\s*00/.test(raw);
  let d = raw.replace(/\D/g, "").replace(/^00/, "");
  if (d.startsWith("54") && d.length >= 12) d = d.slice(2);
  else if (international) return /^[1-9]\d{9,14}$/.test(d) ? d : null;
  if (d.length === 11 && d.startsWith("9")) d = d.slice(1);
  d = d.replace(/^0/, "");
  if (d.length === 13 && d.startsWith("9")) d = d.slice(1);
  if (d.length === 12) {
    const area = d.startsWith("11") ? 2 : [3, 4].find((n) => d.slice(n, n + 2) === "15");
    if (area && d.slice(area, area + 2) === "15") d = d.slice(0, area) + d.slice(area + 2);
  }
  if (d.length === 10 && d.startsWith("15")) d = `11${d.slice(2)}`;
  if (d.length === 8) d = `11${d}`;
  return /^[1-9]\d{9}$/.test(d) ? `549${d}` : null;
}

const STATUS_TEXT: Record<OrderStatus, string> = {
  pending: "Recibimos tu pedido y queremos coordinar el pago y la entrega.",
  confirmed: "Tu pedido está confirmado.",
  preparing: "Estamos preparando tu pedido.",
  ready: "Tu pedido está listo para entregar. ¿Cuándo te queda cómodo?",
  shipped: "Tu pedido está en camino.",
  delivered: "Registramos la entrega de tu pedido. ¡Gracias por tu compra!",
  cancelled: "Tu pedido fue cancelado. Si tenés dudas, respondé este mensaje.",
};
export function customerMessage(o: { code: string; status: string; customer_name: string; shipping_carrier: string; tracking_code: string }, brand: string): string {
  const first = o.customer_name.trim().split(/\s+/)[0];
  const tracking = o.status === "shipped" && o.tracking_code ? ` Seguimiento${o.shipping_carrier ? ` (${o.shipping_carrier})` : ""}: ${o.tracking_code}.` : "";
  return `Hola${first ? ` ${first}` : ""}! Te escribimos de ${brand} por tu pedido #${o.code}. ${STATUS_TEXT[o.status as OrderStatus] ?? ""}${tracking}`.trim();
}

export type SummaryOrder = {
  code: string; status: string; payment_status: string; customer_name: string; customer_phone: string; delivery_method: string; customer_notes: string;
  subtotal: number; discount: number; shipping_cost: number; total: number; coupon_code: string | null; address: string; locality: string; postal_code: string;
  items: { product_name: string; design_name: string; color_name: string; size_name: string; sku: string; quantity: number; line_total: number }[];
};
/** Texto para pegar en una nota, un chat interno o la etiqueta del paquete. */
export function orderSummary(o: SummaryOrder): string {
  const place = [o.address, o.locality, o.postal_code && `CP ${o.postal_code}`].filter(Boolean).join(", ");
  return [
    `Pedido #${o.code}`,
    `Estado: ${ORDER_STATUS_LABEL[o.status as OrderStatus] ?? o.status} · ${o.payment_status === "paid" ? "Pagado" : "Sin pago registrado"}`,
    "",
    ...o.items.map((i) => `${i.quantity} x ${[i.product_name, i.design_name, i.color_name, i.size_name].filter(Boolean).join(" / ")} (${i.sku}): ${formatARS(i.line_total)}`),
    "",
    ...(o.discount || o.shipping_cost ? [`Subtotal: ${formatARS(o.subtotal)}`] : []),
    ...(o.discount ? [`Descuento${o.coupon_code ? ` ${o.coupon_code}` : ""}: -${formatARS(o.discount)}`] : []),
    ...(o.shipping_cost ? [`Envío: ${formatARS(o.shipping_cost)}`] : []),
    `Total: ${formatARS(o.total)}`,
    "",
    ...(o.customer_name ? [`Cliente: ${o.customer_name}`] : []),
    ...(o.customer_phone ? [`Teléfono: ${o.customer_phone}`] : []),
    ...(o.delivery_method ? [`Entrega: ${o.delivery_method}`] : []),
    ...(place ? [`Dirección: ${place}`] : []),
    ...(o.customer_notes ? [`Observaciones: ${o.customer_notes}`] : []),
  ].join("\n").trim();
}

// ───────── Color ─────────
export const isHex = (h: string) => /^#[0-9a-f]{6}$/i.test(h);
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255].map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i]!, 0);
}
/** Contraste WCAG entre dos colores (1 a 21). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// ───────── CSV ─────────
/** Celda segura: comillas escapadas y fórmulas neutralizadas (=, +, -, @, tabulación y salto al inicio). */
export function csvCell(v: string | number): string {
  if (typeof v === "number") return String(v);
  return `"${(/^\s*[=+\-@\t\r\n\uff1d\uff0b\uff0d\uff20]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
}
/** Punto y coma + BOM: Excel en español lo abre en columnas y con tildes. */
export const toCsv = (rows: (string | number)[][]) => `\uFEFF${rows.map((r) => r.map(csvCell).join(";")).join("\r\n")}\r\n`;
export const csvResponse = (name: string, rows: (string | number)[][]) =>
  new Response(toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}-${todayAR()}.csv"`, "Cache-Control": "no-store" } });

// ───────── Páginas ─────────
/** Direcciones que ya usa la tienda: una página con ese nombre quedaría tapada. */
export const RESERVED_SLUGS = ["productos", "categoria", "coleccion", "producto", "carrito", "pedido", "guia-de-talles", "arrepentimiento", "admin", "api", "sitemap", "robots", "demo", "nueva", "icon", "favicon", "manifest", "catalogo", "marca", "opengraph-image"];
/** Páginas que la tienda enlaza por obligación legal: se editan, no se eliminan. */
export const LEGAL_SLUGS = ["privacidad", "terminos-y-condiciones", "cambios-y-devoluciones", "envios", "contacto"];
