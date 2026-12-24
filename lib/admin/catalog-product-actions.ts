"use server";
import { z } from "zod";
import { must, staffAction, UserError, type SessionDb } from "@/lib/action";
import { generateSchema, id, imageMetaSchema, imagePaths, productSchema, skuSchema, stockSchema } from "@/lib/admin/catalog-schemas";
import { assertPublishable, mustExist, mustUnique, releaseMedia } from "@/lib/admin/catalog-server";
import { skuColor, skuSize, uniqueSku } from "@/lib/admin/catalog-shared";

// ───────── Producto ─────────
export async function saveProduct(rawId: string | null, raw: unknown) {
  return staffAction("admin", async (db) => {
    const productId = id.nullable().parse(rawId);
    const { collection_ids, tag_ids, ...values } = productSchema.parse(raw);
    const slugTaken = ["slug", "Ya hay un producto con esa dirección. Elegí otra."] as const;
    let target = productId;
    if (target) {
      if (values.status === "published") await assertPublishable(db, target, values.is_upcoming);
      mustExist(mustUnique(await db.from("products").update(values).eq("id", target).select("id"), ...slugTaken));
    } else {
      // Nace como borrador: todavía no tiene imágenes ni variantes.
      target = mustUnique(await db.from("products").insert({ ...values, status: "draft" }).select("id").single(), ...slugTaken)!.id;
    }
    must(await db.rpc("set_product_relations", { p_product_id: target, p_collection_ids: collection_ids, p_tag_ids: tag_ids }));
    return { id: target };
  });
}

export async function setProductStatus(rawId: string, rawStatus: "draft" | "published" | "archived") {
  return staffAction("admin", async (db) => {
    const productId = id.parse(rawId);
    const status = z.enum(["draft", "published", "archived"]).parse(rawStatus);
    if (status === "published") {
      const p = mustExist(must(await db.from("products").select("is_upcoming").eq("id", productId)));
      await assertPublishable(db, productId, p.is_upcoming);
    }
    mustExist(must(await db.from("products").update({ status }).eq("id", productId).select("id")));
  });
}

export async function duplicateProduct(rawId: string) {
  return staffAction("admin", async (db) => ({ id: must(await db.rpc("duplicate_product", { p_product_id: id.parse(rawId) }))! }));
}

export async function deleteProduct(rawId: string) {
  return staffAction("admin", async (db) => {
    const productId = id.parse(rawId);
    const images = must(await db.from("product_images").select("url").eq("product_id", productId))!;
    const res = await db.from("products").delete().eq("id", productId).select("id");
    if (res.error?.message === "VARIANT_IN_USE") throw new UserError("Tiene pedidos en curso y no se puede eliminar. Archivalo para sacarlo de la tienda.");
    mustExist(must(res));
    await releaseMedia(db, images.map((i) => i.url));
  });
}

// ───────── Imágenes ─────────
export async function addImages(rawId: string, rawPaths: string[]) {
  return staffAction("admin", async (db) => {
    const productId = id.parse(rawId);
    const paths = imagePaths.parse(rawPaths);
    const [product, last] = await Promise.all([
      db.from("products").select("name").eq("id", productId),
      db.from("product_images").select("sort_order").eq("product_id", productId).order("sort_order", { ascending: false }).limit(1),
    ]);
    const { name } = mustExist(must(product));
    const start = must(last)![0]?.sort_order ?? 0;
    const bucket = db.storage.from("media");
    must(await db.from("product_images").insert(paths.map((path, i) => ({
      product_id: productId, storage_path: path, url: bucket.getPublicUrl(path).data.publicUrl, alt: name, sort_order: start + (i + 1) * 10,
    }))));
  });
}

export async function updateImage(rawId: string, raw: unknown) {
  return staffAction("admin", async (db) => {
    mustExist(must(await db.from("product_images").update(imageMetaSchema.parse(raw)).eq("id", id.parse(rawId)).select("id")));
  });
}

export async function deleteImage(rawId: string) {
  return staffAction("admin", async (db) => {
    const imageId = id.parse(rawId);
    const image = mustExist(must(await db.from("product_images").select("url,product_id,product:products(status)").eq("id", imageId)));
    if (image.product?.status === "published") {
      const others = must(await db.from("product_images").select("id").eq("product_id", image.product_id).neq("id", imageId).limit(1))!;
      if (!others.length) throw new UserError("Es la única imagen de un producto publicado. Subí otra antes de borrarla.");
    }
    must(await db.from("product_images").delete().eq("id", imageId));
    await releaseMedia(db, [image.url]);
  });
}

// ───────── Variantes ─────────
export async function generateVariants(rawId: string, raw: unknown) {
  return staffAction("admin", async (db) => {
    const productId = id.parse(rawId);
    const { colorIds, sizeIds, base } = generateSchema.parse(raw);
    const [colors, sizes, existing, similar] = await Promise.all([
      db.from("colors").select("id,name").in("id", colorIds).order("sort_order"),
      db.from("sizes").select("id,name").in("id", sizeIds).order("sort_order"),
      db.from("product_variants").select("color_id,size_id").eq("product_id", productId),
      db.from("product_variants").select("sku").like("sku", `${base}%`).limit(1000),
    ]);
    const have = new Set(must(existing)!.map((v) => `${v.color_id}:${v.size_id}`));
    const taken = new Set(must(similar)!.map((v) => v.sku));
    const rows = must(colors)!.flatMap((c) => must(sizes)!.filter((s) => !have.has(`${c.id}:${s.id}`)).map((s) => ({
      product_id: productId, color_id: c.id, size_id: s.id, sku: uniqueSku([base, skuColor(c.name), skuSize(s.name)], taken),
    })));
    if (!rows.length) throw new UserError("Esas combinaciones ya existen.");
    must(await db.from("product_variants").insert(rows));
    return { created: rows.length };
  });
}

export async function updateSku(rawId: string, sku: string) {
  return staffAction("admin", async (db) => {
    const res = await db.from("product_variants").update(skuSchema.parse({ sku })).eq("id", id.parse(rawId)).select("id");
    mustExist(mustUnique(res, "sku", "Ese SKU ya lo usa otra variante."));
  });
}

/** Un producto publicado (que no sea próximo ingreso) no puede quedarse sin variantes activas. */
async function assertKeepsActive(db: SessionDb, ids: string[]) {
  const touched = mustExist(must(await db.from("product_variants").select("product_id,product:products(status,is_upcoming)").in("id", ids)));
  if (touched.product?.status !== "published" || touched.product.is_upcoming) return;
  const active = must(await db.from("product_variants").select("id").eq("product_id", touched.product_id).eq("is_active", true))!;
  if (active.every((v) => ids.includes(v.id))) throw new UserError("El producto está publicado y se quedaría sin variantes activas. Pasalo a borrador primero.");
}

export async function setVariantsActive(rawIds: string[], active: boolean) {
  return staffAction("admin", async (db) => {
    const ids = z.array(id).min(1).max(500).parse(rawIds);
    if (!active) await assertKeepsActive(db, ids);
    mustExist(must(await db.from("product_variants").update({ is_active: z.boolean().parse(active) }).in("id", ids).select("id")));
  });
}

export async function deleteVariant(rawId: string) {
  return staffAction("admin", async (db) => {
    const variantId = id.parse(rawId);
    await assertKeepsActive(db, [variantId]);
    must(await db.from("product_variants").delete().eq("id", variantId));
  });
}

/** Ajusta el stock de una o varias variantes con un único motivo. Cada una queda registrada como movimiento. */
export async function adjustStock(raw: unknown) {
  return staffAction("admin", async (db) => {
    const { mode, reason, entries } = stockSchema.parse(raw);
    const current = new Map(must(await db.from("product_variants").select("id,sku,stock").in("id", entries.map((e) => e.variantId)))!.map((v) => [v.id, v]));
    // Se revisa todo antes de tocar nada; la función de la base vuelve a comprobarlo con bloqueo.
    for (const e of entries) {
      const v = current.get(e.variantId);
      if (!v) throw new UserError("Una de las variantes ya no existe. Actualizá la página.");
      if ((mode === "set" ? 0 : v.stock) + e.quantity < 0) throw new UserError(`${v.sku}: el stock no puede quedar en negativo.`);
    }
    const failed: string[] = [];
    for (const e of entries) {
      const { error } = await db.rpc("adjust_stock", { p_variant_id: e.variantId, p_mode: mode, p_quantity: e.quantity, p_reason: reason });
      if (error) failed.push(current.get(e.variantId)!.sku);
    }
    if (failed.length) throw new UserError(`No se pudo ajustar: ${failed.join(", ")}. El resto se guardó. Revisá el stock actual antes de reintentar.`);
  });
}
