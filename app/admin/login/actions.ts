"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { clientId } from "@/lib/client-id";
import { serviceClient } from "@/lib/supabase/service";
import { sessionClient } from "@/lib/supabase/server";

const Login = z.object({ email: z.email().max(254), password: z.string().min(1).max(200) });

export async function signIn(_: string | null, form: FormData): Promise<string | null> {
  const parsed = Login.safeParse(Object.fromEntries(form));
  if (!parsed.success) return "Ingresá tu email y contraseña.";
  const { data: allowed } = await serviceClient().rpc("allow_login", { p_client: await clientId() });
  if (allowed === false) return "Demasiados intentos. Esperá unos minutos.";
  const db = await sessionClient();
  const { data, error } = await db.auth.signInWithPassword(parsed.data);
  if (error) return error.status === 429 ? "Demasiados intentos. Esperá unos minutos." : "Email o contraseña incorrectos.";
  const { data: p } = await db.from("profiles").select("role,is_active").eq("id", data.user.id).maybeSingle();
  if (!p?.role || !p.is_active) {
    await db.auth.signOut();
    return "Esta cuenta no tiene acceso al panel.";
  }
  redirect("/admin");
}

export async function signOut() {
  const db = await sessionClient();
  await db.auth.signOut();
  redirect("/admin/login");
}
