import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sessionClient } from "@/lib/supabase/server";

export type Role = "admin" | "employee";
export type Staff = { id: string; email: string; name: string; role: Role };

/** Verifica el token contra Supabase Auth y lee el rol desde la base (nunca desde metadatos del usuario). */
export const getStaff = cache(async (): Promise<Staff | null> => {
  const db = await sessionClient();
  const { data } = await db.auth.getUser();
  if (!data.user) return null;
  const { data: p } = await db.from("profiles").select("id,email,full_name,role,is_active").eq("id", data.user.id).maybeSingle();
  if (!p?.is_active || (p.role !== "admin" && p.role !== "employee")) return null;
  return { id: p.id, email: p.email ?? "", name: p.full_name || p.email || "", role: p.role };
});

/** Para páginas: redirige si no hay acceso. */
export async function requireStaff(role?: "admin"): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  if (role === "admin" && staff.role !== "admin") redirect("/admin?denegado=1");
  return staff;
}
