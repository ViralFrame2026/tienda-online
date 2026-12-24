"use server";
import { z } from "zod";
import { must, staffAction } from "@/lib/action";

const Adjust = z.object({
  mode: z.enum(["set", "add", "remove"], "Elegí el tipo de ajuste."),
  quantity: z.string().trim().regex(/^\d{1,6}$/, "Ingresá una cantidad entera.").transform(Number),
  reason: z.string().trim().min(3, "Indicá un motivo (mínimo 3 letras).").max(300, "Motivo: máximo 300 caracteres."),
}).refine((v) => v.mode === "set" || v.quantity > 0, { path: ["quantity"], message: "La cantidad tiene que ser mayor a cero." });

/** Devuelve el stock resultante. PostgreSQL bloquea la fila y registra el movimiento. */
export async function adjustStock(variantId: string, input: { mode: string; quantity: string; reason: string }) {
  return staffAction("staff", async (db) => {
    const p = Adjust.parse(input);
    return must(await db.rpc("adjust_stock", {
      p_variant_id: z.uuid("Variante inválida.").parse(variantId), p_mode: p.mode === "set" ? "set" : "add", p_quantity: p.mode === "remove" ? -p.quantity : p.quantity, p_reason: p.reason,
    }));
  });
}
