import "server-only";
import { must } from "@/lib/action";
import { isSortable, saleState, type Item, type Kind } from "@/lib/admin/catalog-shared";
import { sessionClient } from "@/lib/supabase/server";

const USES: Record<Kind, string> = {
  categories: "products(count)", collections: "product_collections(count)", designs: "products(count)",
  tags: "product_tags(count)", sizes: "product_variants(count)", colors: "product_variants(count)",
};

export async function listItems(kind: Kind): Promise<Item[]> {
  const db = await sessionClient();
  const rows = must(await db.from(kind as "categories").select(`*, uses:${USES[kind]}` as "*").order(isSortable(kind) ? "sort_order" : "name").order("name"));
  return (rows as unknown as (Omit<Item, "uses"> & { uses: { count: number }[] })[]).map((r) => ({ ...r, uses: r.uses[0]?.count ?? 0 }));
}

// ───────── Productos ─────────
export const PRODUCTS_PER_PAGE = 20;
export type StockFilter = "agotado" | "bajo";
export type ProductQuery = { q: string; status?: string; category?: string; stock?: StockFilter; page: number };

const ROW = `id,name,slug,price,sale_price,sale_starts_at,sale_ends_at,status,is_demo,is_upcoming,low_stock_threshold,
  category:categories(name),images:product_images(url),variants:product_variants(stock,is_active)` as const;

export async function listProducts({ q, status, category, stock, page }: ProductQuery) {
  const db = await sessionClient();
  // search_text se guarda sin tildes y en minúsculas; el SKU se busca aparte.
  const terms = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).slice(0, 6);
  const sku = q.trim().toUpperCase().replace(/[^A-Z0-9.-]/g, "");
  let search = "";
  if (terms.length) {
    search = `and(${terms.map((t) => `search_text.like.*${t}*`).join(",")})`;
    const bySku = sku.length > 1 ? must(await db.from("product_variants").select("product_id").like("sku", `%${sku}%`).limit(1000))! : [];
    const ids = [...new Set(bySku.map((v) => v.product_id))].slice(0, 100);
    if (ids.length) search += `,id.in.(${ids.join(",")})`;
  }
  const build = () => {
    let b = db.from("products").select(ROW, { count: "exact" });
    if (search) b = b.or(search);
    if (status) b = b.eq("status", status);
    if (category === "ninguna") b = b.is("category_id", null);
    else if (category) b = b.eq("category_id", category);
    if (stock) b = b.eq("is_upcoming", false);
    return b.order("sort_order", { referencedTable: "images" }).limit(1, { referencedTable: "images" })
      .order("created_at", { ascending: false }).order("id");
  };
  const enrich = (rows: NonNullable<Awaited<ReturnType<typeof build>>["data"]>) => rows.map(({ variants, images, ...p }) => {
    const active = variants.filter((v) => v.is_active);
    const total = active.reduce((n, v) => n + v.stock, 0);
    return {
      ...p, image: images[0]?.url ?? null, sale: saleState(p), total, variantCount: active.length,
      soldOut: !p.is_upcoming && total === 0,
      low: !p.is_upcoming && total > 0 && active.some((v) => v.stock <= p.low_stock_threshold),
    };
  });

  const from = (page - 1) * PRODUCTS_PER_PAGE;
  if (!stock) {
    const res = await build().range(from, from + PRODUCTS_PER_PAGE - 1);
    if (res.error?.code === "PGRST103") return { items: [], total: 0 }; // página fuera de rango
    return { items: enrich(must(res)!), total: res.count ?? 0 };
  }
  // El stock compara contra el umbral de cada producto: se evalúa acá, sobre la lista ya filtrada.
  const all: ReturnType<typeof enrich> = [];
  for (let at = 0; ; at += 500) {
    const rows = must(await build().range(at, at + 499))!;
    all.push(...enrich(rows).filter((p) => (stock === "agotado" ? p.soldOut : p.low)));
    if (rows.length < 500) break;
  }
  return { items: all.slice(from, from + PRODUCTS_PER_PAGE), total: all.length };
}
export type ProductRow = Awaited<ReturnType<typeof listProducts>>["items"][number];

/** Opciones para los selectores de la ficha de producto. */
export async function productOptions() {
  const db = await sessionClient();
  const [categories, designs, charts, collections, tags] = await Promise.all([
    db.from("categories").select("id,name").eq("rule", "manual").order("sort_order"),
    db.from("designs").select("id,name").order("sort_order"),
    db.from("size_charts").select("id,name").order("sort_order"),
    db.from("collections").select("id,name").order("sort_order"),
    db.from("tags").select("id,name").order("name"),
  ]);
  return { categories: must(categories)!, designs: must(designs)!, charts: must(charts)!, collections: must(collections)!, tags: must(tags)! };
}
export type ProductOptions = Awaited<ReturnType<typeof productOptions>>;

export async function getProductForEdit(id: string) {
  const db = await sessionClient();
  const p = must(await db.from("products").select(`*, images:product_images(id,url,alt,color_id,sort_order,created_at),
    variants:product_variants(id,sku,stock,is_active,color:colors(id,name,hex,sort_order),size:sizes(id,name,sort_order)),
    collections:product_collections(collection_id),tags:product_tags(tag_id)`).eq("id", id).maybeSingle());
  if (!p) return null;
  return {
    ...p,
    images: [...p.images].sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at)),
    variants: [...p.variants].sort((a, b) => a.color.sort_order - b.color.sort_order || a.size.sort_order - b.size.sort_order),
  };
}
export type EditableProduct = NonNullable<Awaited<ReturnType<typeof getProductForEdit>>>;
