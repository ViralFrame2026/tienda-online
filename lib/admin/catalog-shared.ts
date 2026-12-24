import { slugify } from "@/lib/format";

// Reglas puras del catálogo, compartidas entre servidor y navegador.

// ───────── Fechas (hora argentina, UTC-3 fijo) ─────────
/** "2026-01-10T09:30" (hora argentina) → ISO en UTC. */
export const fromLocalInput = (v: string) => new Date(`${v}:00-03:00`).toISOString();
/** ISO en UTC → valor para <input type="datetime-local"> en hora argentina. */
export const toLocalInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - 3 * 3600_000).toISOString().slice(0, 16) : "");

// ───────── Importes ─────────
/** "$25.000", "25.000" o "25000" → 25000. null si no es un entero en pesos. */
export function parsePesos(text: string): number | null {
  const s = text.replace(/[\s$]/g, "");
  return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(s) ? Number(s.replaceAll(".", "")) : null;
}
export const pesosInput = (n: number | null) => (n === null ? "" : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."));
export const applyPercent = (price: number, percent: number) => Math.round((price * (100 - percent)) / 100);

type Sale = { price: number; sale_price: number | null; sale_starts_at: string | null; sale_ends_at: string | null };
/** Mismo criterio que effective_price() en la base. */
export function saleState(p: Sale, now = Date.now()): "none" | "active" | "scheduled" | "expired" {
  if (p.sale_price === null) return "none";
  if (p.sale_ends_at && Date.parse(p.sale_ends_at) <= now) return "expired";
  if (p.sale_starts_at && Date.parse(p.sale_starts_at) > now) return "scheduled";
  return "active";
}

// ───────── Medidas ─────────
/** "52,5" o "52.5" → 52.5. null si no es una medida válida (hasta un decimal, entre 0 y 300). */
export function parseCm(text: string): number | null {
  const s = text.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d)?$/.test(s)) return null;
  const n = Number(s);
  return n > 0 && n < 300 ? n : null;
}

// ───────── SKU ─────────
export const SKU_PATTERN = /^[A-Z0-9][A-Z0-9._-]{1,59}$/;
const words = (t: string) => slugify(t).toUpperCase().split("-").filter(Boolean);
/** "Remera Oversize" → "REM-OVER" */
export const skuBase = (name: string) => words(name).slice(0, 2).map((w, i) => w.slice(0, i ? 4 : 3)).join("-");
/** "Negro" → "NEG", "Azul marino" → "AZMA" */
export const skuColor = (name: string) => { const w = words(name); return w.length > 1 ? w.slice(0, 2).map((x) => x.slice(0, 2)).join("") : (w[0] ?? "").slice(0, 3); };
/** "M" → "M", "Único" → "U" */
export const skuSize = (name: string) => { const s = words(name).join(""); return s === "UNICO" ? "U" : s.slice(0, 8); };
/** SKU libre a partir de sus partes. Lo agrega a `taken` para no repetirlo en la misma tanda. */
export function uniqueSku(parts: string[], taken: Set<string>): string {
  const root = parts.filter(Boolean).join("-").slice(0, 55);
  let sku = root;
  for (let n = 2; taken.has(sku); n++) sku = `${root}-${n}`;
  taken.add(sku);
  return sku;
}

// ───────── Publicación ─────────
/** Qué le falta a un producto para poder publicarse. */
export function missingToPublish(p: { images: number; activeVariants: number; upcoming: boolean }): string[] {
  const out: string[] = [];
  if (p.images < 1) out.push("una imagen");
  if (!p.upcoming && p.activeVariants < 1) out.push("una variante activa");
  return out;
}

// ───────── Secciones simples ─────────
export const KINDS = {
  categories: { path: "/admin/categorias", title: "Categorías", one: "categoría", newLabel: "Nueva categoría", saved: "Categoría guardada", removed: "Categoría eliminada", fields: ["slug", "description", "image", "rule", "visible"] },
  collections: { path: "/admin/colecciones", title: "Colecciones", one: "colección", newLabel: "Nueva colección", saved: "Colección guardada", removed: "Colección eliminada", fields: ["slug", "description", "image", "visible", "featured", "demo"] },
  designs: { path: "/admin/disenos", title: "Diseños", one: "diseño", newLabel: "Nuevo diseño", saved: "Diseño guardado", removed: "Diseño eliminado", fields: ["slug", "description", "image", "visible", "demo"] },
  tags: { path: "/admin/etiquetas", title: "Etiquetas", one: "etiqueta", newLabel: "Nueva etiqueta", saved: "Etiqueta guardada", removed: "Etiqueta eliminada", fields: ["slug"] },
  sizes: { path: "/admin/talles-y-colores", title: "Talles", one: "talle", newLabel: "Nuevo talle", saved: "Talle guardado", removed: "Talle eliminado", fields: [] },
  colors: { path: "/admin/talles-y-colores", title: "Colores", one: "color", newLabel: "Nuevo color", saved: "Color guardado", removed: "Color eliminado", fields: ["hex"] },
} as const satisfies Record<string, { path: string; title: string; one: string; newLabel: string; saved: string; removed: string; fields: readonly string[] }>;
export type Kind = keyof typeof KINDS;
export type KindField = "slug" | "description" | "image" | "rule" | "visible" | "featured" | "demo" | "hex";
export const hasField = (kind: Kind, f: KindField) => (KINDS[kind].fields as readonly string[]).includes(f);
export const isSortable = (kind: Kind) => kind !== "tags";

export type Item = {
  id: string; name: string; uses: number; slug?: string; description?: string; image_url?: string | null; rule?: string;
  is_visible?: boolean; is_featured?: boolean; is_demo?: boolean; hex?: string;
};
export type Option = { id: string; name: string };

// ───────── Cupones ─────────
export type CouponState = "active" | "inactive" | "scheduled" | "expired" | "used_up";
export function couponState(c: { is_active: boolean; starts_at: string | null; ends_at: string | null; max_uses: number | null; used_count: number }, now = Date.now()): CouponState {
  if (!c.is_active) return "inactive";
  if (c.ends_at && Date.parse(c.ends_at) <= now) return "expired";
  if (c.max_uses !== null && c.used_count >= c.max_uses) return "used_up";
  return c.starts_at && Date.parse(c.starts_at) > now ? "scheduled" : "active";
}
