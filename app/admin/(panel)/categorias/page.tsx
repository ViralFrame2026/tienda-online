import type { Metadata } from "next";
import { ItemManager } from "@/components/admin/catalog/item-manager";
import { listItems } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Categorías" };

export default async function CategoriesPage() {
  await requireStaff("admin");
  return <ItemManager kind="categories" items={await listItems("categories")} description="Ordenan el menú y el catálogo. Cada producto pertenece a una sola categoría; las automáticas se arman solas." />;
}
