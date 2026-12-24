"use client";
import { ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";
import { uploadImage } from "@/lib/admin/upload-action";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

/** Reduce a maxSide px y convierte a WebP (JPG en Safari) en el navegador. Descarta metadatos (ubicación incluida). */
export async function shrinkImage(file: File, maxSide = 1800): Promise<File> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * k);
    canvas.height = Math.round(bmp.height * k);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.85));
    let blob = await encode("image/webp");
    // Safari no codifica WebP y devuelve un PNG, que en una foto pesa varios MB. Un PNG original se deja así: puede tener transparencia.
    if (blob?.type === "image/png" && file.type !== "image/png") blob = await encode("image/jpeg");
    return blob ? new File([blob], `imagen.${blob.type.split("/")[1]}`, { type: blob.type }) : file;
  } catch {
    return file; // el servidor valida y rechaza si no es una imagen
  }
}

export type Uploaded = { url: string; path: string };
export async function uploadFile(file: File, folder: "products" | "brand" | "taxonomy", maxSide?: number): Promise<Uploaded> {
  const form = new FormData();
  form.set("file", await shrinkImage(file, maxSide));
  form.set("folder", folder);
  const res = await uploadImage(form);
  if (!res.ok) throw new Error(res.error);
  return res.data;
}

/** Una sola imagen. Con `name`, agrega un input oculto con la URL para enviarla en un <form>. */
export function ImageField({ label, name, value, onChange, folder, hint, maxSide }: {
  label: string; name?: string; value: string | null; onChange?: (url: string | null) => void; folder: "brand" | "taxonomy"; hint?: string; maxSide?: number;
}) {
  const id = useId();
  const [url, setUrl] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (u: string | null) => { setUrl(u); onChange?.(u); };
  return (
    <div className="grid content-start gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-3">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-ui border border-line bg-mist">
          {url ? <Image src={url} alt="" fill sizes="96px" className="object-contain" /> : <ImagePlus aria-hidden className="absolute inset-0 m-auto size-6 text-graphite" />}
        </div>
        <div className="flex flex-wrap gap-2">
          <label htmlFor={id} className="inline-flex min-h-11 cursor-pointer items-center rounded-ui border border-ink px-4 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 hover:bg-mist">
            {busy ? "Subiendo…" : url ? "Cambiar" : "Subir imagen"}
            <input id={id} type="file" accept={ACCEPT} disabled={busy} aria-label={label} className="sr-only" onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true); setError("");
              try { set((await uploadFile(file, folder, maxSide)).url); } catch (err) { setError((err as Error).message); }
              setBusy(false);
            }} />
          </label>
          {url && <button type="button" onClick={() => set(null)} aria-label={`Quitar ${label.toLowerCase()}`} className="grid size-11 place-items-center rounded-ui text-danger hover:bg-mist"><Trash2 aria-hidden className="size-5" /></button>}
        </div>
      </div>
      {name && <input type="hidden" name={name} value={url ?? ""} />}
      {error ? <p role="alert" className="text-sm font-medium text-danger">{error}</p> : hint && <p className="text-sm text-graphite">{hint}</p>}
    </div>
  );
}
