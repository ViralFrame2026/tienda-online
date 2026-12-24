"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** Diálogo nativo: foco atrapado, Escape y fondo inerte. side="right" lo convierte en panel lateral. */
export function Dialog({ open, onClose, title, children, side = "center", footer }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; side?: "center" | "right" | "left"; footer?: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);
  const shape = side === "center" ? "m-auto max-h-[90dvh] w-[min(40rem,calc(100vw-2rem))]"
    : `my-0 h-dvh max-h-none w-[min(27rem,100vw)] max-w-none ${side === "right" ? "mr-0 ml-auto" : "ml-0 mr-auto"}`;
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={`bg-paper p-0 text-ink backdrop:bg-black/55 ${shape} ${side === "center" ? "dialog-pop" : side === "right" ? "dialog-right" : "dialog-left"}`}>
      {open && (
        <div className="flex h-full max-h-[inherit] flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
            <h2 className="text-lg font-bold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Cerrar" className="grid size-11 place-items-center rounded-ui hover:bg-mist"><X aria-hidden className="size-5" /></button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
          {footer && <footer className="border-t border-line p-5">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
