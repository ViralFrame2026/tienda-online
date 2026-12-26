import { absolute } from "@/components/store/seo";
import { getSettings } from "@/lib/catalog";
import { feedXml, type FeedProduct } from "@/lib/feed";
import { publicClient } from "@/lib/supabase/public";

export const revalidate = 300;

const SELECT = `id,slug,name,description,composition,is_upcoming,seo_description,category:categories(name),
  images:product_images(url,color_id,sort_order),
  variants:product_variants(id,sku,stock,is_active,color:colors(id,name),size:sizes(name))` as const;
const CHUNK = 200;

/** Catálogo para Google Merchant Center y para Instagram/Facebook. Sin productos de demostración. */
export async function GET() {
  const db = publicClient();
  const settings = await getSettings();
  const products: FeedProduct[] = [];
  for (let from = 0; ; from += CHUNK) {
    const rows = await db.from("products").select(SELECT).eq("status", "published").eq("is_demo", false).order("id").range(from, from + CHUNK - 1);
    if (rows.error) throw new Error(`Catálogo: ${rows.error.message}`);
    const ids = rows.data.map((p) => p.id);
    const prices = ids.length ? await db.from("catalog_products").select("id,price,list_price").in("id", ids) : { data: [], error: null };
    if (prices.error) throw new Error(`Catálogo: ${prices.error.message}`);
    for (const p of rows.data) {
      const price = prices.data.find((x) => x.id === p.id);
      if (price?.price == null || price.list_price == null) continue;
      products.push({
        ...p, url: absolute(`/producto/${p.slug}`), price: price.price, listPrice: price.list_price, category: p.category?.name ?? "",
        images: p.images.toSorted((a, b) => a.sort_order - b.sort_order).map((i) => ({ url: absolute(i.url), color_id: i.color_id })),
        variants: p.variants.filter((v) => v.is_active),
      });
    }
    if (rows.data.length < CHUNK) break;
  }
  return new Response(feedXml({ brand: settings.brand_name, url: absolute("/"), products }), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
