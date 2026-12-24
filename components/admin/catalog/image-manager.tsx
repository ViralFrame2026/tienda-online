"use client";
import { ImagePlus } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { FormError, OrderButtons } from "@/components/admin/catalog/parts";
import { useAction } from "@/components/admin/catalog/use-action";
import { uploadFile } from "@/components/admin/image-upload";
import { Badge, Card, EmptyState } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { addImages, deleteImage, updateImage } from "@/lib/admin/catalog-product-actions";
import type { EditableProduct } from "@/lib/admin/catalog-queries";
import type { Item } from "@/lib/admin/catalog-shared";

type ProductImage = EditableProduct["images"][number];

function ImageCard({ image, index, ids, colors, readOnly }: { image: ProductImage; index: number; ids: string[]; colors: Item[]; readOnly: boolean }) {
  const { run, pending, fields } = useAction();
  const [alt, setAlt] = useState(image.alt);
  const label = `imagen ${index + 1}`;
  const save = (change: { alt: string; color_id: string }, success: string) => run(() => updateImage(image.id, change), { success });
  return (
    <li className="grid content-start gap-3 rounded-ui border border-line p-3">
      <div className="relative aspect-square overflow-hidden rounded-ui bg-mist">
        <Image src={image.url} alt={image.alt} fill sizes="(min-width: 1024px) 240px, (min-width: 640px) 45vw, 90vw" className="object-contain" />
        {index === 0 && <span className="absolute top-2 left-2"><Badge tone="dark">Portada</Badge></span>}
      </div>
      {readOnly ? <p className="text-sm text-graphite">{image.alt || "Sin texto alternativo"}</p> : <>
        <form className="grid gap-2" noValidate onSubmit={(e) => { e.preventDefault(); save({ alt, color_id: image.color_id ?? "" }, "Texto guardado"); }}>
          <Input label="Texto alternativo" value={alt} maxLength={200} error={fields.alt} hint={alt ? undefined : "Describí la foto para quien no puede verla."} onChange={(e) => setAlt(e.target.value)} />
          {alt !== image.alt && <Button type="submit" size="sm" pending={pending}>Guardar texto</Button>}
        </form>
        <Select label="Color que muestra" value={image.color_id ?? ""} disabled={pending} onChange={(e) => save({ alt: image.alt, color_id: e.target.value }, "Color guardado")}>
          <option value="">Todos los colores</option>{colors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <div className="flex items-center justify-between">
          <OrderButtons horizontal table="product_images" ids={ids} index={index} name={label} />
          <ActionButton size="sm" variant="ghost" className="text-danger!" aria-label={`Eliminar ${label}`} action={() => deleteImage(image.id)} success="Imagen eliminada"
            confirm={{ title: "Eliminar imagen", text: "La imagen se quita del producto. Esta acción no se puede deshacer.", label: "Eliminar" }}>Eliminar</ActionButton>
        </div>
      </>}
    </li>
  );
}

export function ImageManager({ product, colors, readOnly }: { product: EditableProduct; colors: Item[]; readOnly: boolean }) {
  const { run, pending } = useAction();
  const [progress, setProgress] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const ids = product.images.map((i) => i.id);
  const busy = Boolean(progress) || pending;

  const upload = async (files: File[]) => {
    const paths: string[] = [];
    const failed: string[] = [];
    // De a una: así el orden se respeta y un archivo malo no frena al resto.
    for (const [i, file] of files.entries()) {
      setProgress(files.length === 1 ? "Subiendo…" : `Subiendo ${i + 1} de ${files.length}…`);
      try { paths.push((await uploadFile(file, "products")).path); } catch (e) { failed.push(`${file.name}: ${(e as Error).message}`); }
    }
    setProgress("");
    setErrors(failed);
    if (paths.length) run(() => addImages(product.id, paths), { success: paths.length === 1 ? "Imagen agregada" : `${paths.length} imágenes agregadas` });
  };

  return (
    <Card title="Imágenes" actions={!readOnly && (
      <label className={`inline-flex min-h-11 items-center gap-2 rounded-ui bg-ink px-4 text-sm font-semibold text-on-ink focus-within:outline-2 focus-within:outline-offset-2 ${busy ? "opacity-60" : "cursor-pointer hover:bg-graphite"}`}>
        <ImagePlus aria-hidden className="size-4" /><span aria-live="polite">{progress || "Subir imágenes"}</span>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" disabled={busy} aria-label="Subir imágenes" className="sr-only"
          onChange={(e) => { const files = [...(e.target.files ?? [])].slice(0, 30); e.target.value = ""; if (files.length) void upload(files); }} />
      </label>
    )}>
      <div className="grid gap-4">
        {!readOnly && <p className="text-sm text-graphite">La primera es la portada. Podés elegir hasta 30 fotos juntas; se optimizan solas.</p>}
        {errors.length > 0 && <FormError text={`No se pudieron subir: ${errors.join(" ")}`} />}
        {product.images.length === 0
          ? <EmptyState title="Sin imágenes" text="Para publicar el producto necesitás al menos una foto." />
          : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Imágenes del producto">{product.images.map((img, i) => <ImageCard key={img.id} image={img} index={i} ids={ids} colors={colors} readOnly={readOnly} />)}</ul>}
      </div>
    </Card>
  );
}
