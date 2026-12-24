"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label = "Copiar pedido" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("done");
    } catch {
      // Navegadores sin permiso de portapapeles (p. ej. dentro de otras apps)
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      setState(document.execCommand("copy") ? "done" : "failed");
      area.remove();
    }
  }
  return (
    <div>
      <Button variant="outline" size="lg" className="w-full" onClick={copy}>{state === "done" ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}{state === "done" ? "Pedido copiado" : label}</Button>
      <p role="status" className="sr-only">{state === "done" ? "Pedido copiado" : ""}</p>
      {state === "failed" && <p role="alert" className="mt-2 text-sm text-danger">No pudimos copiarlo. Seleccioná el texto del mensaje y copialo a mano.</p>}
    </div>
  );
}
