"use client";
import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";

export type NavLink = { href: string; label: string; sale?: boolean };

export function MobileMenu({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="-ml-3 xl:hidden">
      <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menú" aria-haspopup="dialog" className="grid size-11 place-items-center rounded-ui hover:bg-mist"><Menu aria-hidden className="size-6" /></button>
      <Dialog open={open} onClose={close} title="Menú" side="left">
        <nav aria-label="Menú principal">
          <ul>
            {[{ href: "/productos", label: "Todos los productos" } as NavLink, ...links].map((l) => (
              <li key={l.href}><Link href={l.href} onClick={close} className={`display flex min-h-12 items-center py-1.5 text-2xl ${l.sale ? "text-accent" : ""}`}>{l.label}</Link></li>
            ))}
          </ul>
          <ul className="mt-6 border-t border-line pt-4">
            {[["/guia-de-talles", "Guía de talles"], ["/envios", "Envíos"], ["/contacto", "Contacto"]].map(([href, label]) => (
              <li key={href}><Link href={href!} onClick={close} className="flex min-h-11 items-center">{label}</Link></li>
            ))}
          </ul>
        </nav>
      </Dialog>
    </div>
  );
}
