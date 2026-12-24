import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ImageManager } from "@/components/admin/catalog/image-manager";
import { DeleteProductButton, DuplicateButton } from "@/components/admin/catalog/product-actions";
import { ProductForm } from "@/components/admin/catalog/product-form";
import { VariantManager } from "@/components/admin/catalog/variant-manager";
import { PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { getProductForEdit, listItems, productOptions } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Editar producto" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [product, options, colors, sizes] = await Promise.all([getProductForEdit(id), productOptions(), listItems("colors"), listItems("sizes")]);
  if (!product) notFound();
  const readOnly = staff.role !== "admin";
  const jump = "inline-flex min-h-11 items-center px-1 text-sm font-semibold underline underline-offset-4";
  return (
    <>
      <PageHeader title={product.name} back={{ href: "/admin/productos", label: "Productos" }} description={readOnly ? "Vista de solo lectura." : undefined} actions={<>
        {product.status === "published" && <a href={`/producto/${product.slug}`} target="_blank" rel="noreferrer" className={buttonClass({ variant: "ghost" })}>Ver en la tienda</a>}
        {!readOnly && <><DuplicateButton variant="outline" id={product.id} name={product.name} /><DeleteProductButton variant="danger" id={product.id} name={product.name} redirectTo="/admin/productos" /></>}
      </>} />
      <nav aria-label="Secciones del producto" className="mb-4 flex flex-wrap gap-x-5"><a href="#datos" className={jump}>Datos</a><a href="#imagenes" className={jump}>Imágenes ({product.images.length})</a><a href="#variantes" className={jump}>Variantes y stock ({product.variants.length})</a></nav>
      <div className="grid gap-6">
        <div id="datos" className="min-w-0 scroll-mt-20"><ProductForm key={product.id} product={product} options={options} readOnly={readOnly} /></div>
        <div id="imagenes" className="min-w-0 scroll-mt-20"><ImageManager product={product} colors={colors} readOnly={readOnly} /></div>
        <div id="variantes" className="min-w-0 scroll-mt-20"><VariantManager product={product} colors={colors} sizes={sizes} readOnly={readOnly} /></div>
      </div>
    </>
  );
}
