"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action";

type Options<T> = {
  success?: string;
  onOk?: (data: T) => void;
  inline?: boolean;
  /** Formulario donde enfocar el primer campo con error. */
  form?: HTMLElement;
};

/**
 * Ejecuta Server Actions con estado de carga, errores por campo y aviso.
 * Con `inline`, el error se muestra solo dentro del formulario (los avisos quedan detrás de un diálogo abierto).
 */
export function useAction() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ error: string; fields: Record<string, string>; form?: HTMLElement }>({ error: "", fields: {} });
  const toast = useToast();
  const router = useRouter();

  useEffect(() => {
    if (Object.keys(result.fields).length) result.form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);

  function run<T>(action: () => Promise<ActionResult<T>>, { success, onOk, inline, form }: Options<T> = {}) {
    start(async () => {
      let res: ActionResult<T>;
      try { res = await action(); } catch { res = { ok: false, error: "No pudimos conectarnos. Revisá tu conexión y probá de nuevo." }; }
      if (!res.ok) {
        setResult({ error: res.error, fields: res.fields ?? {}, form });
        // Con errores por campo, el formulario ya los muestra y enfoca el primero.
        if (!inline && !(form && Object.keys(res.fields ?? {}).length)) toast(res.error, "error");
        return;
      }
      setResult({ error: "", fields: {} });
      if (success) toast(success);
      onOk?.(res.data);
      router.refresh();
    });
  }
  return { run, pending, error: result.error, fields: result.fields, toast, router };
}
