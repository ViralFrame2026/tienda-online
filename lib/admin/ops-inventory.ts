import "server-only";
import { must, type SessionDb } from "@/lib/action";
import { plain } from "@/lib/admin/ops-utils";

const SELECT = "id,sku,stock,is_active,color:colors(name,hex,sort_order),size:sizes(name,sort_order),product:products!inner(id,name,status,is_upcoming,is_demo,low_stock_threshold)" as const;
const CHUNK = 1000; // límite de filas de PostgREST

async function fetchChunk(db: SessionDb, from: number) {
  return must(await db.from("product_variants").select(SELECT).order("id").range(from, from + CHUNK - 1)) ?? [];
}
export type StockRow = Awaited<ReturnType<typeof fetchChunk>>[number];

/** Todas las variantes ordenadas por producto, color y talle. Comparar con el umbral de cada producto obliga a filtrar acá. */
export async function allVariants(db: SessionDb): Promise<StockRow[]> {
  const rows: StockRow[] = [];
  for (;;) {
    const chunk = await fetchChunk(db, rows.length);
    rows.push(...chunk);
    if (chunk.length < CHUNK) break;
  }
  return rows.sort((a, b) => a.product.name.localeCompare(b.product.name, "es") || a.product.id.localeCompare(b.product.id)
    || a.color.sort_order - b.color.sort_order || a.color.name.localeCompare(b.color.name, "es") || a.size.sort_order - b.size.sort_order);
}

const onSale = (v: StockRow) => v.is_active && v.product.status === "published" && !v.product.is_upcoming;
/** Mismas definiciones que admin_dashboard(), para que los números coincidan. */
export const isLow = (v: StockRow) => onSale(v) && v.stock <= v.product.low_stock_threshold;

export const STOCK_FILTERS = { bajo: "Stock bajo", agotado: "Sin stock", "productos-agotados": "Productos agotados", inactivas: "Inactivas" } as const;
export type StockFilter = keyof typeof STOCK_FILTERS;
export const isStockFilter = (f: string): f is StockFilter => Object.hasOwn(STOCK_FILTERS, f);

export function filterVariants(rows: StockRow[], filter: StockFilter | "", q: string): StockRow[] {
  const words = plain(q).split(/\s+/).filter(Boolean);
  let out = rows;
  if (filter === "bajo") out = out.filter(isLow);
  if (filter === "agotado") out = out.filter((v) => v.is_active && v.stock === 0);
  if (filter === "inactivas") out = out.filter((v) => !v.is_active);
  if (filter === "productos-agotados") {
    const withStock = new Set(rows.filter((v) => v.is_active && v.stock > 0).map((v) => v.product.id));
    out = out.filter((v) => onSale(v) && !withStock.has(v.product.id));
  }
  return words.length ? out.filter((v) => { const t = plain(`${v.sku} ${v.product.name} ${v.color.name} ${v.size.name}`); return words.every((w) => t.includes(w)); }) : out;
}
