import "server-only";
import { updateTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { getStaff, type Staff } from "@/lib/auth";
import { STORE_TAG } from "@/lib/supabase/public";
import { sessionClient } from "@/lib/supabase/server";

export type ActionResult<T = undefined> = { ok: true; data: T; message?: string } | { ok: false; error: string; fields?: Record<string, string> };
export type SessionDb = Awaited<ReturnType<typeof sessionClient>>;

const DB_ERRORS: Record<string, string> = {
  NOT_AUTHORIZED: "No tenés permiso para hacer esto.",
  ORDER_NOT_FOUND: "No encontramos el pedido.",
  ORDER_NOT_PENDING: "Este pedido ya fue confirmado o cancelado.",
  ORDER_NOT_CONFIRMED: "Confirmá la venta antes de registrar el pago.",
  ORDER_ALREADY_CANCELLED: "El pedido ya estaba cancelado.",
  INVALID_TRANSITION: "Ese cambio de estado no es posible.",
  INSUFFICIENT_STOCK: "No hay stock suficiente",
  COUPON_EXHAUSTED: "El cupón de este pedido ya llegó a su máximo de usos. Para respetar el descuento, un administrador puede subir el máximo en Cupones; si no, cancelá el pedido.",
  VARIANT_DELETED: "Una variante del pedido ya no existe. Cancelá el pedido y armá uno nuevo.",
  VARIANT_IN_USE: "Tiene pedidos en curso. Desactivala o archivá el producto en lugar de eliminarlo.",
  REASON_REQUIRED: "Indicá un motivo (mínimo 3 letras).",
  NEGATIVE_STOCK: "El stock no puede quedar en negativo.",
  INVALID_QUANTITY: "Cantidad inválida.",
  INVALID_PAYMENT: "Completá el importe y el medio de pago.",
  VARIANT_NOT_FOUND: "La variante ya no existe. Actualizá la página.",
  PRODUCT_NOT_FOUND: "El producto ya no existe. Actualizá la página.",
  USER_NOT_FOUND: "El usuario ya no existe. Actualizá la página.",
  LAST_ADMIN: "Tiene que quedar al menos un administrador activo.",
};

export function dbErrorMessage(e: { message?: string; code?: string; details?: string | null }): string {
  const known = DB_ERRORS[e.message ?? ""];
  if (known) return e.message === "INSUFFICIENT_STOCK" && e.details ? `${known}: ${e.details}.` : known;
  if (e.code === "23505") return "Ya existe un registro con ese nombre, dirección o SKU.";
  if (e.code === "23503") return "Está en uso y no se puede eliminar.";
  if (e.code === "23514" || e.code === "22P02") return "Hay un dato con formato inválido.";
  if (e.code === "42501") return DB_ERRORS.NOT_AUTHORIZED!;
  return "No pudimos completar la operación. Probá de nuevo.";
}

/** Lanzalo dentro de staffAction para devolver un mensaje al usuario. */
export class UserError extends Error {}

/** Desempaqueta una respuesta de Supabase o lanza un error ya traducido. */
export function must<T>(res: { data: T; error: { message: string; code?: string; details?: string | null } | null }): T {
  if (res.error) {
    const message = dbErrorMessage(res.error);
    if (message.startsWith("No pudimos")) console.error("[db]", res.error.code, res.error.message);
    throw new UserError(message);
  }
  return res.data;
}

/**
 * Envuelve TODA Server Action del panel: verifica rol, ejecuta con la sesión del usuario (RLS),
 * traduce errores y refresca la tienda pública.
 */
export async function staffAction<T>(role: "admin" | "staff", fn: (db: SessionDb, staff: Staff) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const staff = await getStaff();
    if (!staff) return { ok: false, error: "Tu sesión venció. Ingresá de nuevo en otra pestaña y volvé a intentar: lo que escribiste sigue acá." };
    if (role === "admin" && staff.role !== "admin") return { ok: false, error: DB_ERRORS.NOT_AUTHORIZED! };
    const data = await fn(await sessionClient(), staff);
    updateTag(STORE_TAG);
    return { ok: true, data };
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const i of e.issues) fields[i.path.join(".")] ??= i.message;
      return { ok: false, error: e.issues[0]?.message ?? "Revisá los datos.", fields };
    }
    if (e instanceof UserError) return { ok: false, error: e.message };
    console.error("[action]", e);
    return { ok: false, error: "No pudimos completar la operación. Probá de nuevo." };
  }
}
