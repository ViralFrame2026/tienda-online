import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/catalog/product-form";
import { PageHeader } from "@/components/admin/ui";
import { productOptions } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Nuevo producto" };

export default async function NewProductPage() {
  await requireStaff("admin");
  return (
    <>
      <PageHeader title="Nuevo producto" back={{ href: "/admin/productos", label: "Productos" }} description="Primero cargá los datos. Al guardar pasás a las imágenes, las variantes y el stock." />
      <ProductForm product={null} options={await productOptions()} />
    </>
  );
}
