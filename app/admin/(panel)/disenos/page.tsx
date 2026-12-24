import type { Metadata } from "next";
import { ItemManager } from "@/components/admin/catalog/item-manager";
import { listItems } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Diseños" };

export default async function DesignsPage() {
  await requireStaff("admin");
  return <ItemManager kind="designs" items={await listItems("designs")} description="La estampa o el modelo de cada prenda. Sirven para filtrar el catálogo." />;
}
