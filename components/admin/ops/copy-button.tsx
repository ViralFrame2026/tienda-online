"use client";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function CopyButton({ text, children, done = "Copiado" }: { text: string; children: React.ReactNode; done?: string }) {
  const toast = useToast();
  return (
    <Button variant="outline" size="sm" className="min-h-11" onClick={async () => {
      try { await navigator.clipboard.writeText(text); toast(done); } catch { toast("El navegador no permitió copiar.", "error"); }
    }}><Copy aria-hidden className="size-4" />{children}</Button>
  );
}
