import type { Metadata } from "next";
import { ItemManager } from "@/components/admin/catalog/item-manager";
import { PageHeader } from "@/components/admin/ui";
import { listItems } from "@/lib/admin/catalog-queries";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Talles y colores" };

export default async function SizesAndColorsPage() {
  await requireStaff("admin");
  const [sizes, colors] = await Promise.all([listItems("sizes"), listItems("colors")]);
  return (
    <>
      <PageHeader title="Talles y colores" description="Las opciones que después combinás para crear las variantes de cada producto." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <ItemManager embedded kind="sizes" items={sizes} description="El orden de esta lista es el que ve el cliente al elegir." />
        <ItemManager embedded kind="colors" items={colors} description="Elegí un tono parecido al de la prenda real." />
      </div>
    </>
  );
}
