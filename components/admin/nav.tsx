"use client";
import { Boxes, ClipboardList, ExternalLink, FileText, FolderTree, Gauge, KeyRound, Layers, LogOut, Mail, Menu, Palette, Percent, Ruler, Settings, Shapes, Shirt, Star, Tag, Undo2, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/admin/login/actions";
import { Dialog } from "@/components/ui/dialog";
import type { Role } from "@/lib/auth";

const GROUPS = [
  { title: "Ventas", items: [
    { href: "/admin", label: "Resumen", icon: Gauge }, { href: "/admin/pedidos", label: "Pedidos", icon: ClipboardList },
    { href: "/admin/inventario", label: "Inventario", icon: Boxes }, { href: "/admin/arrepentimientos", label: "Arrepentimientos", icon: Undo2 },
    { href: "/admin/cupones", label: "Cupones", icon: Percent, admin: true } ] },
  { title: "Catálogo", items: [
    { href: "/admin/productos", label: "Productos", icon: Shirt }, { href: "/admin/destacados", label: "Destacados", icon: Star, admin: true },
    { href: "/admin/categorias", label: "Categorías", icon: FolderTree, admin: true }, { href: "/admin/colecciones", label: "Colecciones", icon: Layers, admin: true },
    { href: "/admin/disenos", label: "Diseños", icon: Shapes, admin: true }, { href: "/admin/etiquetas", label: "Etiquetas", icon: Tag, admin: true },
    { href: "/admin/talles-y-colores", label: "Talles y colores", icon: Palette, admin: true }, { href: "/admin/medidas", label: "Guías de medidas", icon: Ruler, admin: true } ] },
  { title: "Tienda", items: [
    { href: "/admin/paginas", label: "Páginas", icon: FileText, admin: true }, { href: "/admin/suscriptores", label: "Suscriptores", icon: Mail, admin: true },
    { href: "/admin/usuarios", label: "Usuarios", icon: Users, admin: true }, { href: "/admin/configuracion", label: "Configuración", icon: Settings, admin: true } ] },
];

function Links({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Panel" className="grid gap-5">
      {GROUPS.map((g) => {
        const items = g.items.filter((i) => role === "admin" || !("admin" in i));
        if (!items.length) return null;
        return (
          <div key={g.title}>
            <p className="mb-1 px-3 text-xs font-semibold text-graphite">{g.title}</p>
            <ul>{items.map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? path === href : path.startsWith(href);
              return <li key={href}><Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-ui px-3 text-sm font-medium ${active ? "bg-ink text-on-ink" : "hover:bg-mist"}`}><Icon aria-hidden className="size-4" />{label}</Link></li>;
            })}</ul>
          </div>
        );
      })}
    </nav>
  );
}

export function AdminNav({ role, name, brand }: { role: Role; name: string; brand: string }) {
  const [open, setOpen] = useState(false);
  const footer = (
    <div className="grid gap-1 text-sm">
      <Link href="/" target="_blank" className="flex min-h-10 items-center gap-3 rounded-ui px-3 font-medium hover:bg-mist"><ExternalLink aria-hidden className="size-4" />Ver tienda</Link>
      <Link href="/admin/usuarios/mi-cuenta" onClick={() => setOpen(false)} className="flex min-h-10 items-center gap-3 rounded-ui px-3 font-medium hover:bg-mist"><KeyRound aria-hidden className="size-4" />Mi contraseña</Link>
      <form action={signOut}><button className="flex min-h-10 w-full items-center gap-3 rounded-ui px-3 font-medium hover:bg-mist"><LogOut aria-hidden className="size-4" />Cerrar sesión</button></form>
      <p className="truncate px-3 pt-2 text-xs text-graphite" title={name}>{name} · {role === "admin" ? "Administrador" : "Empleado"}</p>
    </div>
  );
  return (
    <>
      <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-paper px-2 py-2 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="Abrir menú" className="grid size-11 place-items-center rounded-ui hover:bg-mist"><Menu aria-hidden className="size-5" /></button>
        <span className="truncate font-bold">{brand}</span>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Menú" side="left" footer={footer}><Links role={role} onNavigate={() => setOpen(false)} /></Dialog>
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-paper lg:flex">
        <p className="truncate px-6 py-5 font-bold">{brand}</p>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4"><Links role={role} /></div>
        <div className="border-t border-line p-3">{footer}</div>
      </aside>
    </>
  );
}
