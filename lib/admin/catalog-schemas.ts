import "server-only";
import { z } from "zod";
import { fromLocalInput, parsePesos, SKU_PATTERN } from "@/lib/admin/catalog-shared";
import { MEASUREMENTS } from "@/lib/domain";
import { supabaseUrl } from "@/lib/env";

export const id = z.uuid("Identificador inválido.");
const text = (max: number) => z.string("Dato inválido.").trim().max(max, `Usá hasta ${max} caracteres.`);
const name = (max: number) => text(max).min(1, "Completá el nombre.");
const slug = z.string().trim().max(120, "Usá hasta 120 caracteres.").regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Usá solo minúsculas, números y guiones. Por ejemplo: remera-negra.");
const flag = z.boolean("Dato inválido.");
const optionalId = z.union([z.literal("").transform(() => null), id]);

const pesos = z.string().transform((v, ctx) => {
  const n = parsePesos(v);
  if (n === null) ctx.addIssue({ code: "custom", message: v.trim() ? "Usá pesos enteros, sin centavos. Por ejemplo: 25.000." : "Completá el importe." });
  else if (n < 1 || n > 100_000_000) ctx.addIssue({ code: "custom", message: "El importe tiene que estar entre $1 y $100.000.000." });
  else return n;
  return z.NEVER;
});
const blank = z.string().regex(/^\s*$/).transform(() => null);
const optionalPesos = z.string().transform((v, ctx) => {
  if (!v.trim()) return null;
  const r = pesos.safeParse(v);
  if (r.success) return r.data;
  ctx.addIssue({ code: "custom", message: r.error.issues[0]!.message });
  return z.NEVER;
});
const localDate = z.string().transform((v, ctx) => {
  if (!v.trim()) return null;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) {
    try { return fromLocalInput(v); } catch { /* fecha imposible */ }
  }
  ctx.addIssue({ code: "custom", message: "Fecha inválida." });
  return z.NEVER;
});
const count = (max: number) => z.string().trim().regex(/^\d{1,7}$/, "Usá un número entero, de 0 en adelante.").transform(Number).refine((n) => n <= max, `El máximo es ${max}.`);

/** Solo rutas del sitio o archivos del propio Storage: nada de imágenes de terceros. */
const image = z.string().nullable().transform((v) => v || null)
  .refine((v) => v === null || /^\/[^/\\]/.test(v) || v.startsWith(`${supabaseUrl()}/storage/v1/object/public/media/`), "Imagen inválida.");

const base = { name: name(80), slug, description: text(1000), image_url: image, is_visible: flag };
export const ITEM_SCHEMAS = {
  categories: z.object({ ...base, rule: z.enum(["manual", "on_sale", "new_arrivals"], "Elegí cómo se arma la categoría.") }),
  collections: z.object({ ...base, is_featured: flag, is_demo: flag }),
  designs: z.object({ ...base, is_demo: flag }),
  tags: z.object({ name: name(40), slug }),
  sizes: z.object({ name: name(20) }),
  colors: z.object({ name: name(40), hex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, "Usá el formato #RRGGBB. Por ejemplo: #1D2A44.").transform((v) => v.toUpperCase()) }),
};

const endAfterStart = (a: string | null, b: string | null) => !a || !b || b > a;

export const productSchema = z.object({
  name: name(120), slug, description: text(5000),
  category_id: optionalId, design_id: optionalId, size_chart_id: optionalId,
  collection_ids: z.array(id).max(100), tag_ids: z.array(id).max(100),
  price: pesos, sale_price: optionalPesos, sale_starts_at: localDate, sale_ends_at: localDate,
  composition: text(1000), care_instructions: text(1000),
  status: z.enum(["draft", "published", "archived"], "Elegí un estado."),
  is_featured: flag, is_new: flag, is_upcoming: flag, is_demo: flag,
  low_stock_threshold: count(100_000),
  seo_title: text(120), seo_description: text(320),
}).superRefine((p, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (p.sale_price !== null && p.sale_price >= p.price) issue("sale_price", "El precio promocional tiene que ser menor que el precio de lista.");
  if (p.sale_price === null && (p.sale_starts_at || p.sale_ends_at)) issue("sale_price", "Cargá el precio promocional o borrá las fechas.");
  if (!endAfterStart(p.sale_starts_at, p.sale_ends_at)) issue("sale_ends_at", "El final tiene que ser posterior al inicio.");
});

export const imageMetaSchema = z.object({ alt: text(200), color_id: optionalId });
export const imagePaths = z.array(z.string().regex(/^products\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/, "Archivo inválido.")).min(1, "Elegí al menos una imagen.").max(30, "Subí hasta 30 imágenes por vez.");

export const skuSchema = z.object({ sku: z.string().trim().transform((v) => v.toUpperCase()).refine((v) => SKU_PATTERN.test(v), "Usá de 2 a 60 letras, números, puntos o guiones, sin espacios.") });
export const generateSchema = z.object({
  colorIds: z.array(id).min(1, "Elegí al menos un color.").max(50),
  sizeIds: z.array(id).min(1, "Elegí al menos un talle.").max(50),
  base: z.string().trim().transform((v) => v.toUpperCase()).refine((v) => /^[A-Z0-9][A-Z0-9.-]{1,29}$/.test(v), "Usá de 2 a 30 letras, números o guiones."),
});
export const stockSchema = z.object({
  mode: z.enum(["set", "add"]),
  reason: text(200).min(3, "Indicá un motivo (mínimo 3 letras)."),
  entries: z.array(z.object({ variantId: id, quantity: z.number().int("Usá números enteros.").min(-1_000_000).max(1_000_000) })).min(1, "Cargá al menos una cantidad.").max(500),
});

export const chartSchema = z.object({
  name: name(80), garment_type: text(80).min(1, "Indicá el tipo de prenda."), notes: text(1000), is_example: flag, is_visible: flag,
  measurements: z.array(z.enum(MEASUREMENTS)).min(1, "Elegí al menos una medida."),
  /** Clave "talle:medida" → texto escrito. */
  values: z.record(z.string(), z.string()),
});

export const couponSchema = z.object({
  code: z.string().trim().transform((v) => v.toUpperCase()).refine((v) => /^[A-Z0-9_-]{3,30}$/.test(v), "Usá de 3 a 30 letras, números o guiones, sin espacios ni tildes."),
  type: z.enum(["percent", "fixed"], "Elegí el tipo de descuento."),
  value: pesos, min_subtotal: optionalPesos.transform((v) => v ?? 0),
  max_uses: z.union([blank, count(1_000_000).refine((n) => n > 0, "Tiene que ser al menos 1. Dejalo vacío si no hay límite.")], "Usá un número entero o dejalo vacío."),
  starts_at: localDate, ends_at: localDate, is_active: flag,
}).superRefine((c, ctx) => {
  if (c.type === "percent" && c.value > 100) ctx.addIssue({ code: "custom", path: ["value"], message: "El porcentaje va de 1 a 100." });
  if (!endAfterStart(c.starts_at, c.ends_at)) ctx.addIssue({ code: "custom", path: ["ends_at"], message: "El final tiene que ser posterior al inicio." });
});
