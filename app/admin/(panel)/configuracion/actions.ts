"use server";
import { z } from "zod";
import { must, staffAction, UserError } from "@/lib/action";
import { removeMedia } from "@/lib/admin/media";
import { contrast, isHex, normalizePhone } from "@/lib/admin/ops-utils";
import type { TablesUpdate } from "@/lib/database.types";
import { supabaseUrl } from "@/lib/env";

const text = (label: string, max: number) => z.string().trim().max(max, `${label}: máximo ${max} caracteres.`);
const flag = z.string().optional().transform((v) => v === "on"); // casilla de un <form>
const list = <T extends z.ZodType>(item: T, max: number, label: string) =>
  z.string().transform((s, ctx) => { try { return JSON.parse(s) as unknown; } catch { ctx.addIssue({ code: "custom", message: "Lista inválida." }); return z.NEVER; } })
    .pipe(z.array(item).max(max, `${label}: máximo ${max}.`));
const hex = (label: string) => z.string().trim().refine(isHex, `${label}: usá un color como #B23A22.`);
const mediaPrefix = () => `${supabaseUrl()}/storage/v1/object/public/media/`;
/** next/image falla con dominios desconocidos: solo se aceptan archivos propios. */
const image = z.string().trim().transform((v) => v || null)
  .refine((v) => v === null || /^\/(?!\/)[\w./-]+$/.test(v) || (v.startsWith(mediaPrefix()) && !v.includes("..")), "Subí la imagen desde este formulario.");
const social = (label: string, host: RegExp) => z.string().trim().max(200, `${label}: máximo 200 caracteres.`)
  .transform((v) => (!v ? "" : v.replace(/^http:\/\//i, "https://").replace(/^(?!https:\/\/)/i, "https://")))
  .refine((v) => { if (!v) return true; try { return host.test(new URL(v).hostname); } catch { return false; } }, `${label}: pegá el enlace completo del perfil.`);

const SECTIONS = {
  brand: z.object({ brand_name: text("Nombre", 60).min(1, "Escribí el nombre de la marca."), tagline: text("Bajada", 120), logo_url: image, favicon_url: image }),
  colors: z.object({ color_accent: hex("Acento"), color_ink: hex("Texto"), color_paper: hex("Fondo") })
    .refine((v) => contrast(v.color_ink, v.color_paper) >= 2, { path: ["color_ink"], message: "Texto y fondo son casi iguales: no se podría leer ni la tienda ni este panel." }),
  whatsapp: z.object({
    whatsapp_number: z.string().transform((v, ctx) => { const n = normalizePhone(v); if (!n) { ctx.addIssue({ code: "custom", message: "Número inválido. Ejemplo: +54 9 11 5591-2747." }); return z.NEVER; } return n; }),
    whatsapp_float_message: text("Mensaje del botón", 300), order_greeting: text("Saludo", 300).min(1, "Escribí el saludo del pedido."), order_closing: text("Cierre", 300),
  }),
  contact: z.object({
    contact_email: z.string().trim().max(254).refine((v) => !v || z.email().safeParse(v).success, "Ingresá un email válido."),
    contact_address: text("Domicilio", 200), business_hours: text("Horario", 200), legal_name: text("Razón social", 160),
    tax_id: z.string().trim().refine((v) => !v || /^\d{2}-?\d{8}-?\d$/.test(v), "CUIT: son 11 números. Ejemplo: 20-12345678-3.").transform((v) => v.replace(/^(\d{2})-?(\d{8})-?(\d)$/, "$1-$2-$3")),
  }),
  social: z.object({
    instagram_url: social("Instagram", /(^|\.)instagram\.com$/i), facebook_url: social("Facebook", /(^|\.)(facebook|fb)\.com$/i),
    tiktok_url: social("TikTok", /(^|\.)tiktok\.com$/i), youtube_url: social("YouTube", /(^|\.)(youtube\.com|youtu\.be)$/i),
  }),
  home: z.object({
    announcement_text: text("Anuncio", 140), hero_title: text("Título", 90), hero_subtitle: text("Subtítulo", 240), hero_image_url: image,
    hero_cta_label: text("Texto del botón", 40).min(1, "Escribí el texto del botón."),
    hero_cta_href: text("Enlace del botón", 300).regex(/^(\/([^/\\]|$)|https:\/\/)/, "Enlace del botón: empezá con / o con https://."),
    benefits: list(z.object({ title: text("Título del beneficio", 60).min(1, "Cada beneficio necesita un título."), text: text("Texto del beneficio", 200) }), 6, "Beneficios"),
  }),
  shipping: z.object({
    shipping_summary: text("Resumen", 400),
    delivery_methods: list(text("Forma de entrega", 80).min(1, "Completá o quitá las formas de entrega vacías."), 10, "Formas de entrega")
      .transform((l) => [...new Set(l)]).refine((l) => l.length > 0, "Dejá al menos una forma de entrega."),
  }),
  seo: z.object({ seo_title: text("Título", 90), seo_description: text("Descripción", 300) }),
  prices: z.object({ show_net_price: flag, vat_rate: z.string().trim().transform((v) => Number(v.replace(",", ".") || NaN)).pipe(z.number("Alícuota: ingresá un número.").min(0, "Alícuota: mínimo 0.").lt(100, "Alícuota: tiene que ser menor a 100.")).transform((n) => Math.round(n * 100) / 100) }),
  newsletter: z.object({ newsletter_enabled: flag }),
  demo: z.object({ show_demo_products: flag }),
} satisfies Record<string, z.ZodType>;
export type SettingsSection = keyof typeof SECTIONS;

const IMAGES = ["logo_url", "favicon_url", "hero_image_url"] as const;

export async function saveSettings(section: SettingsSection, input: Record<string, string>) {
  return staffAction("admin", async (db) => {
    if (!Object.hasOwn(SECTIONS, section)) throw new UserError("Sección inválida.");
    const patch = SECTIONS[section].parse(input) as TablesUpdate<"store_settings">;
    const before = must(await db.from("store_settings").select("logo_url,favicon_url,hero_image_url").eq("id", 1).single());
    const after = must(await db.from("store_settings").update(patch).eq("id", 1).select("logo_url,favicon_url,hero_image_url").single());
    if (!before || !after) throw new UserError("No pudimos guardar la configuración.");
    // Los archivos reemplazados no quedan ocupando espacio.
    const inUse = new Set(IMAGES.map((k) => after[k]));
    const prefix = `${mediaPrefix()}brand/`;
    await removeMedia(db, IMAGES.map((k) => before[k]).filter((u): u is string => Boolean(u?.startsWith(prefix) && !inUse.has(u))).map((u) => u.slice(mediaPrefix().length)));
  });
}

export async function deleteDemo(confirmation: string) {
  return staffAction("admin", async (db) => {
    if (confirmation.trim().toUpperCase() !== "BORRAR") throw new UserError("Escribí BORRAR para confirmar.");
    return must(await db.rpc("delete_demo_data")) as { products: number; orders: number };
  });
}
