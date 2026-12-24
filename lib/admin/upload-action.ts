"use server";
import { randomUUID } from "node:crypto";
import { staffAction, UserError } from "@/lib/action";
import { sniffImage } from "@/lib/admin/media";

const FOLDERS = ["products", "brand", "taxonomy"];
const MAX_BYTES = 3.5 * 1024 * 1024;

/** Sube una imagen al bucket "media". FormData: file, folder. */
export async function uploadImage(form: FormData) {
  return staffAction("admin", async (db) => {
    const file = form.get("file");
    const folder = String(form.get("folder"));
    if (!(file instanceof File) || !FOLDERS.includes(folder)) throw new UserError("Archivo inválido.");
    if (file.size > MAX_BYTES) throw new UserError("La imagen supera los 3,5 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind) throw new UserError("Formato no admitido. Usá JPG, PNG, WebP o AVIF.");
    const path = `${folder}/${randomUUID()}.${kind.ext}`;
    const bucket = db.storage.from("media");
    const { error } = await bucket.upload(path, bytes, { contentType: kind.mime, cacheControl: "31536000", upsert: false });
    if (error) {
      console.error("[upload]", error.message);
      throw new UserError("No pudimos guardar la imagen.");
    }
    return { path, url: bucket.getPublicUrl(path).data.publicUrl };
  });
}
