"use client";
import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { NavLink } from "@/components/store/mobile-menu";
import { buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { controlClass } from "@/components/ui/field";

/** React no escribe el atributo autofocus, y showModal() lo necesita para no enfocar el botón Cerrar. */
const markAutofocus = (el: HTMLInputElement | null) => el?.setAttribute("autofocus", "");

/** Formulario GET: sin JavaScript navega igual a /productos?q=… */
export function SearchForm({ defaultValue = "", autoFocus, onDone, id }: { defaultValue?: string; autoFocus?: boolean; onDone?: () => void; id: string }) {
  const router = useRouter();
  return (
    <form action="/productos" role="search" className="flex gap-2" onSubmit={(e) => {
      e.preventDefault();
      const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
      onDone?.();
      router.push(q ? `/productos?q=${encodeURIComponent(q)}` : "/productos");
    }}>
      <label htmlFor={id} className="sr-only">Buscar productos</label>
      <input id={id} name="q" type="search" maxLength={80} defaultValue={defaultValue} ref={autoFocus ? markAutofocus : undefined} placeholder="Remera, buzo, gorra" autoComplete="off" className={`${controlClass} min-h-11 min-w-0`} />
      <button type="submit" className={buttonClass()}>Buscar</button>
    </form>
  );
}

export function SearchButton({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Link href="/productos" aria-label="Buscar productos" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setOpen(true); }} className="grid size-11 place-items-center rounded-ui hover:bg-mist"><Search aria-hidden className="size-5" /></Link>
      <Dialog open={open} onClose={close} title="Buscar">
        <SearchForm id="busqueda-encabezado" autoFocus onDone={close} />
        <ul className="mt-5 flex flex-wrap gap-2">
          {links.map((l) => <li key={l.href}><Link href={l.href} onClick={close} className="flex min-h-11 items-center rounded-ui border border-line px-4 text-sm font-medium hover:border-ink">{l.label}</Link></li>)}
        </ul>
      </Dialog>
    </>
  );
}
