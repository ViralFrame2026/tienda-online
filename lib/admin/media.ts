import "server-only";
import type { SessionDb } from "@/lib/action";

/** Tipo real según los primeros bytes. No se confía en la extensión ni en el MIME declarado. */
export function sniffImage(b: Uint8Array): { mime: string; ext: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { mime: "image/png", ext: "png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  if (ascii(4, 8) === "ftyp" && /^avi[fs]$/.test(ascii(8, 12))) return { mime: "image/avif", ext: "avif" };
  return null;
}

export async function removeMedia(db: SessionDb, paths: (string | null)[]) {
  const list = paths.filter((p): p is string => Boolean(p));
  if (list.length) await db.storage.from("media").remove(list);
}
