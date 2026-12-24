import "server-only";
import { cache } from "react";
import type { Category } from "@/lib/catalog";
import { publicClient } from "@/lib/supabase/public";

const COLUMNS = "slug,updated_at,is_demo,is_new,on_sale,price,category_id,design_id,size_ids,color_ids,collection_ids";
type Row = {
  slug: string; updated_at: string; is_demo: boolean; is_new: boolean; on_sale: boolean; price: number; category_id: string | null; design_id: string | null;
  size_ids: string[]; color_ids: string[]; collection_ids: string[];
};

/** Índice liviano del catálogo publicado: opciones de filtro, categorías con productos y sitemap. */
export const getCatalogIndex = cache(async (): Promise<Row[]> => {
  const rows: Row[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await publicClient().from("catalog_products").select(COLUMNS).order("id").range(from, from + size - 1);
    if (error) throw new Error(`Catálogo: ${error.message}`);
    rows.push(...(data as unknown as Row[]));
    if (data.length < size) return rows;
  }
});

export const inCategory = (r: Row, c: Pick<Category, "id" | "rule">) =>
  c.rule === "on_sale" ? r.on_sale : c.rule === "new_arrivals" ? r.is_new : r.category_id === c.id;
