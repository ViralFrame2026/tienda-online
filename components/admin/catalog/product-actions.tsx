"use client";
import { ActionButton } from "@/components/admin/action-button";
import { useAction } from "@/components/admin/catalog/use-action";
import { Button } from "@/components/ui/button";
import { deleteProduct, duplicateProduct, setProductStatus } from "@/lib/admin/catalog-product-actions";

export function DuplicateButton({ id, name, variant = "ghost", size }: { id: string; name: string; variant?: "ghost" | "outline"; size?: "sm" }) {
  const { run, pending, router } = useAction();
  return (
    <Button variant={variant} size={size} pending={pending} aria-label={`Duplicar ${name}`}
      onClick={() => run(() => duplicateProduct(id), { success: "Copia creada como borrador, sin stock", onOk: (d) => router.push(`/admin/productos/${d.id}`) })}>Duplicar</Button>
  );
}

export function DeleteProductButton({ id, name, variant = "ghost", size, redirectTo }: { id: string; name: string; variant?: "ghost" | "danger"; size?: "sm"; redirectTo?: string }) {
  return (
    <ActionButton variant={variant} size={size} className={variant === "ghost" ? "text-danger!" : ""} aria-label={`Eliminar ${name}`} action={() => deleteProduct(id)} success="Producto eliminado" redirectTo={redirectTo}
      confirm={{ title: "Eliminar producto", text: `Vas a eliminar "${name}" con sus imágenes, variantes y stock. Los pedidos anteriores conservan sus datos. Esta acción no se puede deshacer.`, label: "Eliminar" }}>Eliminar</ActionButton>
  );
}

/** Acciones rápidas de cada fila del listado. */
export function ProductRowActions({ id, name, status }: { id: string; name: string; status: string }) {
  const live = status === "published";
  return (
    <div className="flex flex-wrap justify-end gap-1 xl:flex-nowrap">
      <ActionButton variant="outline" size="sm" aria-label={`${live ? "Despublicar" : "Publicar"} ${name}`} action={() => setProductStatus(id, live ? "draft" : "published")}
        success={live ? "Producto en borrador: ya no se ve en la tienda" : "Producto publicado"}>{live ? "Despublicar" : "Publicar"}</ActionButton>
      <DuplicateButton id={id} name={name} size="sm" />
      <DeleteProductButton id={id} name={name} size="sm" />
    </div>
  );
}
