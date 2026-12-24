"use server";
import { z } from "zod";
import { must, staffAction, UserError } from "@/lib/action";
import { chartSchema, couponSchema, id, ITEM_SCHEMAS } from "@/lib/admin/catalog-schemas";
import { fieldErrors, mustExist, mustUnique, releaseMedia } from "@/lib/admin/catalog-server";
import { hasField, isSortable, parseCm, type Kind } from "@/lib/admin/catalog-shared";
import type { Measurement } from "@/lib/domain";

const kindSchema = z.enum(["categories", "collections", "designs", "tags", "sizes", "colors"]);
// Las seis tablas comparten forma. Se tipa con una y zod garantiza las columnas de cada caso.
const asTable = (kind: Kind) => kind as "categories";

export async function saveItem(rawKind: Kind, rawId: string | null, raw: Record<string, unknown>) {
  return staffAction("admin", async (db) => {
    const kind = kindSchema.parse(rawKind);
    const itemId = id.nullable().parse(rawId);
    const values = ITEM_SCHEMAS[kind].parse(raw) as { name: string; slug: string; image_url?: string | null };
    const table = db.from(asTable(kind));
    const unique: [string, string] = hasField(kind, "slug") ? ["slug", "Ya hay un registro con esa dirección. Elegí otra."] : ["name", "Ya existe uno con ese nombre."];
    if (!itemId) {
      const last = isSortable(kind) ? must(await table.select("sort_order").order("sort_order", { ascending: false }).limit(1))![0] : null;
      mustUnique(await table.insert({ ...values, ...(isSortable(kind) && { sort_order: (last?.sort_order ?? 0) + 10 }) }), ...unique);
      return;
    }
    const old = hasField(kind, "image") ? must(await table.select("image_url").eq("id", itemId).maybeSingle())?.image_url : null;
    mustExist(mustUnique(await table.update(values).eq("id", itemId).select("id"), ...unique));
    if (old && old !== values.image_url) await releaseMedia(db, [old]);
  });
}

export async function deleteItem(rawKind: Kind, rawId: string) {
  return staffAction("admin", async (db) => {
    const kind = kindSchema.parse(rawKind);
    const itemId = id.parse(rawId);
    if (kind === "sizes" && must(await db.from("size_measurements").select("id").eq("size_id", itemId).limit(1))!.length) {
      throw new UserError("Este talle está en una guía de medidas. Borrá sus medidas de la guía antes de eliminarlo.");
    }
    if (kind === "colors" && must(await db.from("product_images").select("id").eq("color_id", itemId).limit(1))!.length) {
      throw new UserError("Este color está asociado a imágenes de productos. Quitá esa asociación antes de eliminarlo.");
    }
    const res = await db.from(asTable(kind)).delete().eq("id", itemId).select("*");
    if (res.error?.code === "23503") throw new UserError(`Hay variantes de productos con este ${kind === "sizes" ? "talle" : "color"}. Eliminá esas variantes antes de borrarlo.`);
    await releaseMedia(db, [mustExist(must(res)).image_url]);
  });
}

const FLAGS = {
  categories: ["is_visible"], collections: ["is_visible", "is_featured"], designs: ["is_visible"], size_charts: ["is_visible"],
  products: ["is_featured", "is_new"], coupons: ["is_active"],
} as const;
export type FlagTable = keyof typeof FLAGS;

/** Interruptores de una sola columna, con lista cerrada de tablas y columnas. */
export async function setFlag(table: FlagTable, rawId: string, column: string, value: boolean) {
  return staffAction("admin", async (db) => {
    if (!Object.hasOwn(FLAGS, table) || !(FLAGS[table] as readonly string[]).includes(column)) throw new UserError("Operación inválida.");
    const change = { [column]: z.boolean().parse(value) } as { is_visible: boolean };
    mustExist(must(await db.from(table as "categories").update(change).eq("id", id.parse(rawId)).select("id")));
  });
}

const SORTABLE = ["categories", "collections", "designs", "sizes", "colors", "size_charts", "product_images"] as const;
export type SortTable = (typeof SORTABLE)[number];

/** Guarda el orden completo de una lista. */
export async function saveOrder(rawTable: SortTable, rawIds: string[]) {
  return staffAction("admin", async (db) => {
    const table = z.enum(SORTABLE).parse(rawTable) as "categories";
    const ids = z.array(id).min(1).max(500).parse(rawIds);
    const results = await Promise.all(ids.map((x, i) => db.from(table).update({ sort_order: (i + 1) * 10 }).eq("id", x)));
    results.forEach((r) => must(r));
  });
}

// ───────── Guías de medidas ─────────
export async function saveSizeChart(rawId: string | null, raw: unknown) {
  return staffAction("admin", async (db) => {
    const chartId = id.nullable().parse(rawId);
    const { values, ...chart } = chartSchema.parse(raw);
    const rows: { size_id: string; measurement: Measurement; value_cm: number }[] = [];
    const errors: Record<string, string> = {};
    for (const [key, typed] of Object.entries(values)) {
      if (!typed.trim()) continue;
      const [sizeId, m] = key.split(":");
      const measurement = chart.measurements.find((x) => x === m);
      if (!measurement) continue; // medida desactivada: no se guarda
      const value = parseCm(typed);
      if (value === null) errors[key] = "Usá centímetros con un decimal como máximo. Por ejemplo: 52,5.";
      else rows.push({ size_id: id.parse(sizeId), measurement, value_cm: value });
    }
    if (Object.keys(errors).length) throw fieldErrors(errors);
    if (chart.is_visible && !rows.length) throw fieldErrors({ values: "Cargá al menos una medida o dejá la guía oculta." });

    let target = chartId;
    if (target) mustExist(must(await db.from("size_charts").update(chart).eq("id", target).select("id")));
    else {
      const last = must(await db.from("size_charts").select("sort_order").order("sort_order", { ascending: false }).limit(1))![0];
      target = must(await db.from("size_charts").insert({ ...chart, sort_order: (last?.sort_order ?? 0) + 10 }).select("id").single())!.id;
    }
    // Primero se guarda lo nuevo y después se quita lo sobrante: si algo falla, no se pierden medidas.
    const kept = rows.length
      ? must(await db.from("size_measurements").upsert(rows.map((r) => ({ ...r, size_chart_id: target })), { onConflict: "size_chart_id,size_id,measurement" }).select("id"))!.map((r) => r.id)
      : [];
    const all = must(await db.from("size_measurements").select("id").eq("size_chart_id", target))!;
    const extra = all.map((r) => r.id).filter((x) => !kept.includes(x));
    if (extra.length) must(await db.from("size_measurements").delete().in("id", extra));
    return { id: target };
  });
}

export async function deleteSizeChart(rawId: string) {
  return staffAction("admin", async (db) => {
    mustExist(must(await db.from("size_charts").delete().eq("id", id.parse(rawId)).select("id")));
  });
}

// ───────── Cupones ─────────
export async function saveCoupon(rawId: string | null, raw: unknown) {
  return staffAction("admin", async (db) => {
    const couponId = id.nullable().parse(rawId);
    const values = couponSchema.parse(raw);
    const table = db.from("coupons");
    const res = couponId ? await table.update(values).eq("id", couponId).select("id") : await table.insert(values).select("id");
    mustExist(mustUnique(res, "code", "Ya existe un cupón con ese código."));
  });
}

export async function deleteCoupon(rawId: string) {
  return staffAction("admin", async (db) => {
    mustExist(must(await db.from("coupons").delete().eq("id", id.parse(rawId)).select("id")));
  });
}
