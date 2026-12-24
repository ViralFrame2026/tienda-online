import type { Metadata } from "next";
import { FeaturedManager } from "@/components/admin/catalog/featured-manager";
import { PageHeader } from "@/components/admin/ui";
import { must } from "@/lib/action";
import { requireStaff } from "@/lib/auth";
import { sessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Destacados" };

export default async function FeaturedPage() {
  await requireStaff("admin");
  const db = await sessionClient();
  const [products, collections] = await Promise.all([
    db.from("products").select("id,name,status,is_featured,is_new,images:product_images(url)").neq("status", "archived")
      .order("sort_order", { referencedTable: "images" }).limit(1, { referencedTable: "images" }).order("name").limit(1000),
    db.from("collections").select("id,name,image_url,is_visible,is_featured").order("sort_order"),
  ]);
  return (
    <>
      <PageHeader title="Destacados" description="Elegí qué se muestra en la portada. Cada cambio se guarda en el momento." />
      <FeaturedManager products={must(products)!.map(({ images, ...p }) => ({ ...p, image: images[0]?.url ?? null }))} collections={must(collections)!} />
    </>
  );
}
