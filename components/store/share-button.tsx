"use client";
import { Share2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";

/** Menú de compartir del celular; donde no existe, copia el enlace. */
export function ShareButton({ title, url }: { title: string; url: string }) {
  const toast = useToast();
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); toast("Enlace copiado"); }
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("No pudimos compartirlo. Copiá la dirección del navegador.", "error");
    }
  }
  return <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 hover:no-underline"><Share2 aria-hidden className="size-4" />Compartir</button>;
}
