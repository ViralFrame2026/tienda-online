"use server";
import { getProduct } from "@/lib/catalog";

export type VariantOption = { variantId: string; color: string; size: string; stock: number; price: number; image: string | null };

export async function getVariantOptions(slug: string): Promise<VariantOption[]> {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,120}$/.test(slug)) return [];
  const p = await getProduct(slug);
  if (!p || p.is_upcoming) return [];
  return p.variants.map((v) => ({
    variantId: v.id, color: v.color.name, size: v.size.name, stock: v.stock, price: p.current_price,
    image: (p.images.find((i) => i.color_id === v.color.id) ?? p.images[0])?.url ?? null,
  }));
}
