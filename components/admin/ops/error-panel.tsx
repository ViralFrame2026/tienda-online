"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export function ErrorPanel({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = (error as { digest?: string } | null)?.digest;
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div role="alert" className="grid justify-items-center gap-3 rounded-ui border border-line bg-paper px-6 py-14 text-center">
      <h1 className="text-lg font-bold">No pudimos cargar esta pantalla</h1>
      <p className="max-w-prose text-sm text-graphite">Tus datos no cambiaron. Probá de nuevo y, si sigue igual, avisale a quien mantiene la tienda{digest ? ` con el código ${digest}` : ""}.</p>
      <Button onClick={() => retry()}>Reintentar</Button>
    </div>
  );
}
