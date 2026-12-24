"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type Toast = { id: number; text: string; tone: "ok" | "error" };
const Ctx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const next = useRef(0);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++next.current;
    setItems((l) => [...l.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), tone === "error" ? 7000 : 3500);
  }, []);
  // popover="manual" lo pone en la capa superior: se ve aun con un diálogo modal abierto.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (items.length) el.showPopover();
  }, [items]);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div role="status" aria-live="polite" className="sr-only">{items.at(-1)?.text}</div>
      <div ref={box} popover="manual" aria-hidden className="pointer-events-none fixed inset-x-4 top-auto bottom-[calc(1rem+var(--hud))] m-0 w-auto justify-items-center gap-2 border-0 bg-transparent p-0 open:grid">
        {items.map((t) => (
          <p key={t.id} className={`rounded-ui px-4 py-3 text-sm font-medium shadow-lg ${t.tone === "error" ? "bg-danger text-white" : "bg-ink text-on-ink"}`}>{t.text}</p>
        ))}
      </div>
    </Ctx.Provider>
  );
}
