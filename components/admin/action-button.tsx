"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action";

type Props = Omit<React.ComponentProps<typeof Button>, "onClick" | "pending"> & {
  action: () => Promise<ActionResult<unknown>>;
  /** Si está presente, pide confirmación en un diálogo. */
  confirm?: { title: string; text: string; label: string };
  success?: string;
  /** Ruta a la que ir si sale bien. Sin ella, refresca la página actual. */
  redirectTo?: string;
};

/** Botón que ejecuta una Server Action con estado de carga, confirmación opcional y aviso del resultado. */
export function ActionButton({ action, confirm, success, redirectTo, ...button }: Props) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const run = () => start(async () => {
    const res = await action().catch(() => ({ ok: false as const, error: "No pudimos conectar con el servidor. Probá de nuevo." }));
    setOpen(false);
    if (!res.ok) return toast(res.error, "error");
    if (success) toast(success);
    if (redirectTo) router.push(redirectTo); else router.refresh();
  });
  return (
    <>
      <Button {...button} pending={pending && !open} onClick={() => (confirm ? setOpen(true) : run())} />
      {confirm && (
        <Dialog open={open} onClose={() => setOpen(false)} title={confirm.title} footer={
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Volver</Button><Button variant={button.variant === "danger" ? "danger" : "primary"} pending={pending} onClick={run}>{confirm.label}</Button></div>
        }><p>{confirm.text}</p></Dialog>
      )}
    </>
  );
}
