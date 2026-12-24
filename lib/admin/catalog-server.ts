import "server-only";
import { ZodError } from "zod";
import { must, UserError, type SessionDb } from "@/lib/action";
import { removeMedia } from "@/lib/admin/media";
import { missingToPublish } from "@/lib/admin/catalog-shared";
import { supabaseUrl } from "@/lib/env";

/** Error junto a un campo del formulario (staffAction lo traduce a `fields`). */
export const fieldErrors = (errors: Record<string, string>) =>
  new ZodError(Object.entries(errors).map(([path, message]) => ({ code: "custom", path: [path], message, input: undefined })));

type DbResult<T> = { data: T; error: { message: string; code?: string; details?: string | null } | null };
/** Como must(), pero un valor repetido se informa en su campo. */
export function mustUnique<T>(res: DbResult<T>, field: string, message: string): T {
  if (res.error?.code === "23505") throw fieldErrors({ [field]: message });
  return must(res);
}

/** Una escritura que no afectó filas significa que el registro ya no existe. */
export function mustExist<T>(rows: T[] | null): T {
  if (!rows?.length) throw new UserError("Ese registro ya no existe. Actualizá la página.");
  return rows[0]!;
}

/** Elimina del Storage los archivos que ya nadie usa: ni otro producto o sección, ni la foto guardada en un pedido. */
export async function releaseMedia(db: SessionDb, urls: (string | null | undefined)[]) {
  const prefix = `${supabaseUrl()}/storage/v1/object/public/media/`;
  const own = [...new Set(urls)].filter((u): u is string => Boolean(u?.startsWith(prefix)));
  if (!own.length) return;
  const used = await Promise.all([
    db.from("product_images").select("url").in("url", own),
    db.from("order_items").select("url:image_url").in("image_url", own),
    db.from("categories").select("url:image_url").in("image_url", own),
    db.from("collections").select("url:image_url").in("image_url", own),
    db.from("designs").select("url:image_url").in("image_url", own),
  ]);
  // Ante la duda se conserva el archivo: la fila ya se borró y eso no debe fallar.
  if (used.some((r) => r.error)) return console.error("[media] no se pudo comprobar el uso de las imágenes");
  const keep = new Set(used.flatMap((r) => (r.data ?? []).map((x) => x.url)));
  await removeMedia(db, own.filter((u) => !keep.has(u)).map((u) => u.slice(prefix.length)));
}

export async function assertPublishable(db: SessionDb, productId: string, upcoming: boolean) {
  const [images, variants] = await Promise.all([
    db.from("product_images").select("id").eq("product_id", productId).limit(1),
    db.from("product_variants").select("id").eq("product_id", productId).eq("is_active", true).limit(1),
  ]);
  const missing = missingToPublish({ images: must(images)!.length, activeVariants: must(variants)!.length, upcoming });
  if (missing.length) throw fieldErrors({ status: `Para publicar falta al menos ${missing.join(" y ")}.` });
}
