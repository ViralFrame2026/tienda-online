"use client";
import { useState, useTransition } from "react";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action";

/** Ejecuta una acción del panel: carga, error general, errores por campo y aviso. La pantalla se refresca sola (updateTag). */
export function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const toast = useToast();
  const reset = () => { setError(""); setFields({}); };
  function run<T>(action: () => Promise<ActionResult<T>>, opts: { success?: string; onDone?: (data: T) => void } = {}) {
    start(async () => {
      reset();
      const res = await action().catch(() => ({ ok: false as const, error: "No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo.", fields: undefined }));
      if (!res.ok) { setError(res.error); setFields(res.fields ?? {}); return; }
      if (opts.success) toast(opts.success);
      opts.onDone?.(res.data);
    });
  }
  return { pending, error, fields, run, reset };
}
