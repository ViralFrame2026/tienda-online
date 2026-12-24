import { KeyRound } from "lucide-react";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { NewUser, UserEdit, UserPassword } from "@/components/admin/ops/users";
import { Badge, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { must } from "@/lib/action";
import { requireStaff, type Role } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";
import { updateUser } from "./actions";

export const metadata = { title: "Usuarios" };

export default async function UsersPage() {
  const me = await requireStaff("admin");
  const db = await sessionClient();
  const [users, roles] = await Promise.all([
    db.from("profiles").select("id,email,full_name,role,is_active,created_at").not("role", "is", null).order("is_active", { ascending: false }).order("created_at").then(must),
    db.from("roles").select("id,name,description").order("id").then(must),
  ]);
  return (
    <>
      <PageHeader title="Usuarios" description="Personas con acceso al panel. Nadie puede registrarse por su cuenta." actions={<><Link href="/admin/usuarios/mi-cuenta" className={buttonClass({ variant: "outline" })}><KeyRound aria-hidden className="size-4" />Mi contraseña</Link><NewUser /></>} />
      <ul className="grid gap-3">
        {(users ?? []).map((u) => {
          const name = u.full_name || u.email || "";
          return (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-4 rounded-ui border border-line bg-paper p-5">
              <div className="min-w-0 text-sm">
                <p className="flex flex-wrap items-center gap-2"><span className="font-bold break-words">{name}</span>{u.id === me.id && <span className="text-graphite">(vos)</span>}<Badge tone={u.role === "admin" ? "dark" : "neutral"}>{u.role === "admin" ? "Administrador" : "Empleado"}</Badge>{!u.is_active && <Badge tone="danger">Sin acceso</Badge>}</p>
                <p className="break-all">{u.email}</p>
                <p className="nums text-xs text-graphite">Alta: {formatDate(u.created_at)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <UserEdit id={u.id} name={u.full_name} role={u.role as Role} active={u.is_active} self={u.id === me.id} />
                {u.id !== me.id && <UserPassword id={u.id} name={name} />}
                <ActionButton size="sm" className="min-h-11" variant={u.is_active ? "danger" : "outline"} action={updateUser.bind(null, u.id, { name: u.full_name || (u.email ?? ""), role: u.role!, active: !u.is_active })} success={u.is_active ? "Acceso desactivado" : "Acceso reactivado"}
                  confirm={u.is_active ? { title: "Desactivar acceso", text: u.id === me.id ? "Es tu propia cuenta: vas a perder el acceso al panel de inmediato." : `${name} no va a poder usar el panel. Lo que hizo queda en el historial y podés reactivar su acceso cuando quieras.`, label: "Desactivar" } : undefined}>{u.is_active ? "Desactivar" : "Reactivar"}</ActionButton>
              </div>
            </li>
          );
        })}
      </ul>
      <dl className="mt-6 grid gap-2 text-sm">{(roles ?? []).map((r) => <div key={r.id}><dt className="inline font-bold">{r.name}: </dt><dd className="inline text-graphite">{r.description}</dd></div>)}</dl>
    </>
  );
}
