import type { Metadata } from "next";
import { ItemManager } from "@/components/admin/catalog/item-manager";
import { listItems } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Colecciones" };

export default async function CollectionsPage() {
  await requireStaff("admin");
  return <ItemManager kind="collections" items={await listItems("collections")} description="Agrupan productos por temporada, línea o campaña. Un producto puede estar en varias." />;
}
