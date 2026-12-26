import "server-only";
import { cache } from "react";
import type { Tables } from "@/lib/database.types";
import { searchTerms } from "@/lib/search";
import { publicClient } from "@/lib/supabase/public";

// Lecturas públicas de la tienda (RLS anónima + caché de 60 s con etiqueta "store").

function ok<T>(res: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (res.error) throw new Error(`Catálogo: ${res.error.message}`);
  return res.data as NonNullable<T>;
}

export type Benefit = { title: string; text: string };
export type Settings = Omit<Tables<"store_settings">, "benefits"> & { benefits: Benefit[] };
export const getSettings = cache(async (): Promise<Settings> => {
  const s = ok(await publicClient().from("store_settings").select("*").eq("id", 1).single());
  const benefits = Array.isArray(s.benefits) ? (s.benefits as unknown as Benefit[]).filter((b) => b?.title) : [];
  return { ...s, benefits };
});

export type Category = Tables<"categories">;
export type Collection = Tables<"collections">;
export const getCategories = cache(async () => ok(await publicClient().from("categories").select("*").eq("is_visible", true).order("sort_order")));
export const getCollections = cache(async () => ok(await publicClient().from("collections").select("*").eq("is_visible", true).order("sort_order")));
export const getDesigns = cache(async () => ok(await publicClient().from("designs").select("*").eq("is_visible", true).order("sort_order")));
export const getSizes = cache(async () => ok(await publicClient().from("sizes").select("*").order("sort_order")));
export const getColors = cache(async () => ok(await publicClient().from("colors").select("*").order("sort_order")));
export const getPages = cache(async () => ok(await publicClient().from("pages").select("slug,title,sort_order,updated_at").eq("is_published", true).order("sort_order")));
export const getPage = cache(async (slug: string) => ok(await publicClient().from("pages").select("*").eq("slug", slug).eq("is_published", true).limit(1))[0] ?? null);

export type ProductCard = {
  id: string; name: string; slug: string; price: number; list_price: number; on_sale: boolean; in_stock: boolean; is_new: boolean; is_upcoming: boolean;
  is_demo: boolean; total_stock: number; colors: { name: string; hex: string }[]; sizes: string[]; images: { url: string; alt: string }[];
};
const CARD = "id,name,slug,price,list_price,on_sale,in_stock,is_new,is_upcoming,is_demo,total_stock,colors,size_ids,images";
/** Talles con stock, en orden y por nombre. */
async function toCards(rows: unknown): Promise<ProductCard[]> {
  const sizes = await getSizes();
  return (rows as (Omit<ProductCard, "sizes"> & { size_ids: string[] })[]).map(({ size_ids, ...p }) => ({ ...p, sizes: sizes.filter((s) => size_ids.includes(s.id)).map((s) => s.name) }));
}

export const SORTS = { novedades: "Novedades", "mas-vendidos": "Más vendidos", "menor-precio": "Menor precio", "mayor-precio": "Mayor precio" } as const;
export type Sort = keyof typeof SORTS;
export type CatalogQuery = {
  search?: string; category?: Pick<Category, "id" | "rule">; collectionId?: string; designIds?: string[]; tagId?: string; sizeIds?: string[]; colorIds?: string[];
  minPrice?: number; maxPrice?: number; onlyAvailable?: boolean; onSale?: boolean; isNew?: boolean; featured?: boolean; bestSellers?: boolean;
  sort?: Sort; page?: number; perPage?: number;
};
export const PAGE_SIZE = 12;

export async function searchProducts(q: CatalogQuery): Promise<{ items: ProductCard[]; total: number; page: number; pages: number }> {
  const perPage = q.perPage ?? PAGE_SIZE;
  const page = Math.max(1, Math.min(q.page ?? 1, 500));
  let b = publicClient().from("catalog_products").select(CARD, { count: "exact" });
  if (q.search) {
    const [colors, sizes] = await Promise.all([getColors(), getSizes()]);
    for (const t of searchTerms(q.search, colors, sizes)) {
      b = b.or([
        `search_text.like.%${t.text}%`,
        ...(t.colorIds.length ? [`color_ids.ov.{${t.colorIds.join(",")}}`] : []),
        ...(t.sizeIds.length ? [`size_ids.ov.{${t.sizeIds.join(",")}}`] : []),
      ].join(","));
    }
  }
  if (q.category?.rule === "on_sale" || q.onSale) b = b.eq("on_sale", true);
  else if (q.category?.rule === "new_arrivals" || q.isNew) b = b.eq("is_new", true);
  else if (q.category) b = b.eq("category_id", q.category.id);
  if (q.collectionId) b = b.contains("collection_ids", [q.collectionId]);
  if (q.tagId) b = b.contains("tag_ids", [q.tagId]);
  if (q.designIds?.length) b = b.in("design_id", q.designIds);
  if (q.sizeIds?.length) b = b.overlaps("size_ids", q.sizeIds);
  if (q.colorIds?.length) b = b.overlaps("color_ids", q.colorIds);
  if (q.minPrice) b = b.gte("price", q.minPrice);
  if (q.maxPrice) b = b.lte("price", q.maxPrice);
  if (q.onlyAvailable) b = b.eq("in_stock", true);
  if (q.featured) b = b.eq("is_featured", true);
  if (q.bestSellers) b = b.gt("sold_count", 0);
  const sort = q.sort ?? "novedades";
  if (sort === "menor-precio") b = b.order("price", { ascending: true });
  if (sort === "mayor-precio") b = b.order("price", { ascending: false });
  if (sort === "mas-vendidos") b = b.order("sold_count", { ascending: false });
  b = b.order("published_at", { ascending: false }).order("id");
  const res = await b.range((page - 1) * perPage, page * perPage - 1);
  if (res.error?.code === "PGRST103") return { items: [], total: 0, page, pages: 0 }; // página fuera de rango
  const items = await toCards(ok(res));
  const total = res.count ?? 0;
  return { items, total, page, pages: Math.ceil(total / perPage) };
}

const DETAIL = `*, category:categories(id,name,slug), design:designs(id,name),
  images:product_images(id,url,alt,color_id,sort_order),
  variants:product_variants(id,sku,stock,is_active,color:colors(id,name,hex,sort_order),size:sizes(id,name,sort_order)),
  size_chart:size_charts(id,name,garment_type,measurements,notes,is_example,rows:size_measurements(measurement,value_cm,size:sizes(id,name,sort_order)))` as const;

export const getProduct = cache(async (slug: string) => {
  const db = publicClient();
  const p = ok(await db.from("products").select(DETAIL).eq("slug", slug).eq("status", "published").limit(1))[0];
  if (!p) return null;
  const card = ok(await db.from("catalog_products").select("price,on_sale,in_stock").eq("id", p.id).limit(1))[0];
  return {
    ...p,
    images: [...p.images].sort((a, b) => a.sort_order - b.sort_order),
    variants: p.variants.filter((v) => v.is_active).sort((a, b) => a.color.sort_order - b.color.sort_order || a.size.sort_order - b.size.sort_order),
    current_price: card?.price ?? p.price,
    on_sale: card?.on_sale ?? false,
    in_stock: card?.in_stock ?? false,
  };
});
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

export async function getRelated(p: { id: string; category_id: string | null }, limit = 4): Promise<ProductCard[]> {
  const db = publicClient();
  const base = () => db.from("catalog_products").select(CARD).neq("id", p.id).order("in_stock", { ascending: false }).order("published_at", { ascending: false }).order("id").limit(limit);
  const same = p.category_id ? await toCards(ok(await base().eq("category_id", p.category_id))) : [];
  if (same.length >= limit) return same;
  const rest = await toCards(ok(await base()));
  return [...same, ...rest.filter((r) => !same.some((s) => s.id === r.id))].slice(0, limit);
}

export type SizeChart = {
  id: string; name: string; garment_type: string; measurements: string[]; notes: string; is_example: boolean;
  rows: { measurement: string; value_cm: number; size: { id: string; name: string; sort_order: number } }[];
};
export const getSizeCharts = cache(async (): Promise<SizeChart[]> =>
  ok(await publicClient().from("size_charts")
    .select("id,name,garment_type,measurements,notes,is_example,rows:size_measurements(measurement,value_cm,size:sizes(id,name,sort_order))")
    .eq("is_visible", true).order("sort_order")));
