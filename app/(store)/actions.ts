"use server";
import { z } from "zod";
import { clientId } from "@/lib/client-id";
import { MAX_CART_LINES } from "@/lib/domain";
import { formatARS } from "@/lib/format";
import { getPublicOrder } from "@/lib/order-view";
import { serviceClient } from "@/lib/supabase/service";

// Únicas escrituras que puede iniciar un visitante. Precio, stock y total los calcula PostgreSQL.

const Items = z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(999) })).min(1).max(MAX_CART_LINES);
const text = (max: number) => z.string().trim().max(max).default("");
const Customer = z.object({ name: text(120), phone: text(40), locality: text(120), postal_code: text(12), address: text(200), delivery_method: text(80), notes: text(500) });
export type CustomerInput = z.input<typeof Customer>;
const toDb = (items: z.infer<typeof Items>) => items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity }));

export type QuoteLine = {
  variant_id: string; product_id: string; name: string; slug: string; design: string; color: string; color_hex: string; size: string; sku: string; image_url: string | null;
  unit_price: number; list_price: number; quantity: number; stock: number; line_total: number; is_demo: boolean;
};
export type QuoteIssue = { variant_id: string; code: "UNAVAILABLE" | "UPCOMING" | "OUT_OF_STOCK" | "INSUFFICIENT_STOCK" | "DEMO"; available: number };
export type Quote = {
  lines: QuoteLine[]; issues: QuoteIssue[]; subtotal: number; discount: number; total: number; has_demo: boolean;
  coupon: { code: string; valid: boolean; reason?: "INVALID" | "MIN_SUBTOTAL" | "RATE_LIMITED"; min_subtotal?: number } | null;
};

export async function quoteCart(items: { variantId: string; quantity: number }[], coupon = ""): Promise<Quote | null> {
  const parsed = Items.safeParse(items);
  if (!parsed.success) return null;
  const { data, error } = await serviceClient().rpc("quote_cart", { p_items: toDb(parsed.data), p_coupon: String(coupon ?? "").slice(0, 30), p_client: await clientId() });
  if (error) { console.error("[quote]", error.code, error.message); return null; }
  return data as unknown as Quote;
}

export type OrderResult = { ok: true; code: string; token: string; whatsappUrl: string | null } | { ok: false; error: string; quote?: Quote };

export async function createOrder(input: { items: { variantId: string; quantity: number }[]; customer: CustomerInput; coupon?: string; idempotencyKey: string; expectedTotal: number }): Promise<OrderResult> {
  const items = Items.safeParse(input?.items);
  const customer = Customer.safeParse(input?.customer);
  const key = z.uuid().safeParse(input?.idempotencyKey);
  const expected = z.number().int().min(0).max(2_000_000_000).safeParse(input?.expectedTotal);
  if (!items.success || !expected.success) return { ok: false, error: "El carrito está vacío o tiene cantidades inválidas." };
  if (!customer.success || !key.success) return { ok: false, error: "Revisá los datos: alguno es demasiado largo." };
  const { data, error } = await serviceClient().rpc("create_order", {
    p_items: toDb(items.data), p_customer: customer.data, p_coupon: String(input.coupon ?? "").slice(0, 30), p_idempotency_key: key.data, p_client: await clientId(), p_expected_total: expected.data,
  });
  if (error) { console.error("[order]", error.code, error.message); return { ok: false, error: "No pudimos registrar el pedido. Probá de nuevo en un momento." }; }
  const r = data as unknown as { ok: boolean; error?: string; code: string; token: string; cart?: Quote };
  if (r.ok) {
    // El pedido ya existe: si fallara el armado del enlace, la página del pedido vuelve a intentarlo.
    const view = await getPublicOrder(r.token).catch(() => null);
    return { ok: true, code: r.code, token: r.token, whatsappUrl: view?.url ?? null };
  }
  const messages: Record<string, string> = {
    CART_CHANGED: "Cambió la disponibilidad de algún producto. Revisá el carrito antes de continuar.",
    PRICE_CHANGED: r.cart ? `Cambió el precio: el total era ${formatARS(expected.data)} y ahora es ${formatARS(r.cart.total)}. Si estás de acuerdo, tocá de nuevo para finalizar.` : "",
    COUPON_INVALID: "El cupón ya no es válido para este carrito.",
    RATE_LIMITED: "Hiciste muchos intentos seguidos. Esperá un rato o escribinos por WhatsApp.",
  };
  return { ok: false, error: messages[r.error ?? ""] ?? "No pudimos registrar el pedido.", quote: r.cart };
}

export type FormState = { ok: boolean; message: string } | null;

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("website")) return { ok: true, message: "¡Listo! Te vamos a avisar." }; // trampa para bots
  const email = z.email().max(254).safeParse(form.get("email"));
  if (!email.success) return { ok: false, message: "Ingresá un email válido." };
  const { data, error } = await serviceClient().rpc("subscribe_newsletter", { p_email: email.data, p_client: await clientId() });
  if (error) return { ok: false, message: "No pudimos suscribirte. Probá de nuevo." };
  return data === "RATE_LIMITED" ? { ok: false, message: "Demasiados intentos. Probá más tarde." } : { ok: true, message: "¡Listo! Te vamos a avisar." };
}

const Withdrawal = z.object({
  order_code: text(30), full_name: z.string().trim().min(2, "Ingresá tu nombre.").max(120),
  contact: z.string().trim().min(5, "Ingresá un teléfono o email.").max(160), message: text(1000),
});
export async function requestWithdrawal(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("website")) return { ok: false, message: "No pudimos enviar la solicitud." };
  const p = Withdrawal.safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, message: p.error.issues[0]!.message };
  const { data, error } = await serviceClient().rpc("request_withdrawal", {
    p_order_code: p.data.order_code, p_name: p.data.full_name, p_contact: p.data.contact, p_message: p.data.message, p_client: await clientId(),
  });
  const r = data as { ok: boolean; code?: string } | null;
  if (error || !r) return { ok: false, message: "No pudimos enviar la solicitud. Escribinos por WhatsApp." };
  return r.ok ? { ok: true, message: `Recibimos tu solicitud. Tu código de trámite es ${r.code}. Guardalo.` } : { ok: false, message: "Demasiados intentos. Escribinos por WhatsApp." };
}
