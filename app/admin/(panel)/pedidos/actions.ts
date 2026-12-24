"use server";
import { z } from "zod";
import { must, staffAction, UserError } from "@/lib/action";
import { dayStart, isDay, parseARS, todayAR } from "@/lib/admin/ops-utils";
import { ORDER_FLOW } from "@/lib/domain";

const Id = z.uuid("Pedido inválido.");
const text = (max: number, label: string) => z.string().trim().max(max, `${label}: máximo ${max} caracteres.`);
const MAX_AMOUNT = 1_000_000_000;
const amount = (label: string) => z.string().transform(parseARS).pipe(z.number(`${label}: usá solo números, sin centavos. Ejemplo: 25.000.`).int().min(0).max(MAX_AMOUNT, `${label}: es demasiado alto.`));

export async function confirmOrder(id: string, note: string) {
  return staffAction("staff", async (db) => {
    must(await db.rpc("confirm_order", { p_order_id: Id.parse(id), p_note: text(500, "Nota").parse(note) }));
  });
}

export async function advanceOrder(id: string, status: string, note: string) {
  return staffAction("staff", async (db) => {
    must(await db.rpc("advance_order", { p_order_id: Id.parse(id), p_status: z.enum(ORDER_FLOW, "Estado inválido.").parse(status), p_note: text(500, "Nota").parse(note) }));
  });
}

export async function cancelOrder(id: string, input: { reason: string; restore: boolean }) {
  return staffAction("staff", async (db) => {
    const p = z.object({ reason: text(500, "Motivo").min(3, "Indicá un motivo (mínimo 3 letras)."), restore: z.boolean() }).parse(input);
    must(await db.rpc("cancel_order", { p_order_id: Id.parse(id), p_reason: p.reason, p_restore_stock: p.restore }));
  });
}

const Payment = z.object({
  method: text(60, "Medio de pago").min(1, "Elegí el medio de pago."),
  amount: amount("Importe").pipe(z.number().positive("El importe tiene que ser mayor a cero.")),
  date: z.string().refine(isDay, "Elegí la fecha del pago.").refine((d) => d <= todayAR(), "La fecha no puede ser futura."),
});
export async function registerPayment(id: string, input: { method: string; amount: string; date: string }) {
  return staffAction("staff", async (db) => {
    const p = Payment.parse(input);
    // Hoy: hora real. Otra fecha: mediodía, para que ningún huso horario la corra de día.
    const paidAt = p.date === todayAR() ? undefined : dayStart(p.date).replace("T00", "T12");
    must(await db.rpc("register_payment", { p_order_id: Id.parse(id), p_paid: true, p_method: p.method, p_amount: p.amount, p_paid_at: paidAt }));
  });
}
export async function undoPayment(id: string) {
  return staffAction("staff", async (db) => {
    must(await db.rpc("register_payment", { p_order_id: Id.parse(id), p_paid: false, p_method: "", p_amount: 0 }));
  });
}

const SECTIONS = {
  customer: z.object({
    customer_name: text(120, "Nombre"), customer_phone: text(40, "Teléfono"), delivery_method: text(80, "Forma de entrega"),
    address: text(200, "Dirección"), locality: text(120, "Localidad"), postal_code: text(12, "Código postal"),
  }),
  shipping: z.object({ shipping_carrier: text(80, "Transporte"), tracking_code: text(120, "Seguimiento"), shipping_cost: amount("Costo de envío") }),
  notes: z.object({ admin_notes: text(4000, "Notas") }),
};
export async function updateOrder(id: string, section: keyof typeof SECTIONS, input: Record<string, string>) {
  return staffAction("staff", async (db) => {
    if (!Object.hasOwn(SECTIONS, section)) throw new UserError("Datos inválidos.");
    must(await db.rpc("update_order_details", { p_order_id: Id.parse(id), p: SECTIONS[section].parse(input) }));
  });
}
