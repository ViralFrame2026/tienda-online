import type { Metadata } from "next";
import { ItemManager } from "@/components/admin/catalog/item-manager";
import { listItems } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Etiquetas" };

export default async function TagsPage() {
  await requireStaff("admin");
  return <ItemManager kind="tags" items={await listItems("tags")} description="Palabras clave para agrupar productos por características, como el calce o la ocasión." />;
}
