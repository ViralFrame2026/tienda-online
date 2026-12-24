"use client";
import { useEffect } from "react";
import { Button, buttonClass } from "@/components/ui/button";

export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="shell py-20 md:py-32">
      <h1 className="display max-w-4xl text-[clamp(2.25rem,7vw,5rem)]">No pudimos cargar esta página</h1>
      <p className="mt-6 max-w-prose text-lg text-graphite">Es un problema nuestro. Tu carrito sigue guardado en este dispositivo.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button size="lg" onClick={() => retry()}>Probar de nuevo</Button>
        {/* Carga completa a propósito: descarta el estado que falló. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={buttonClass({ size: "lg", variant: "outline" })}>Ir al inicio</a>
      </div>
    </div>
  );
}
