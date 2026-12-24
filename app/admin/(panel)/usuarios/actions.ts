"use server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { must, staffAction, UserError } from "@/lib/action";
import { supabaseAnonKey, supabaseUrl } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/service";

const Password = z.string().min(10, "Contraseña: mínimo 10 caracteres.").max(72, "Contraseña: máximo 72 caracteres.")
  .regex(/\p{L}/u, "La contraseña tiene que incluir letras.").regex(/\d/, "La contraseña tiene que incluir números.");
const RoleSchema = z.enum(["admin", "employee"], "Elegí un rol.");
const Name = z.string().trim().min(2, "Escribí el nombre.").max(120, "Nombre: máximo 120 caracteres.");
const NewUser = z.object({ email: z.string().trim().toLowerCase().pipe(z.email("Ingresá un email válido.").max(254)), name: Name, role: RoleSchema, password: Password });

export async function createUser(input: z.input<typeof NewUser>) {
  return staffAction("admin", async (db) => {
    const u = NewUser.parse(input);
    const auth = serviceClient().auth.admin;
    const { data, error } = await auth.createUser({ email: u.email, password: u.password, email_confirm: true });
    if (error || !data.user) {
      if (error?.code === "email_exists") throw new UserError("Ya existe una cuenta con ese email.");
      if (error?.code === "weak_password") throw new UserError("La contraseña es demasiado fácil de adivinar. Elegí otra.");
      console.error("[users]", error?.code, error?.message);
      throw new UserError("No pudimos crear la cuenta. Probá de nuevo.");
    }
    const res = await db.rpc("set_staff_member", { p_user_id: data.user.id, p_role: u.role, p_full_name: u.name, p_is_active: true });
    if (res.error) await auth.deleteUser(data.user.id); // no dejar una cuenta sin rol ocupando el email
    must(res);
  });
}

export async function updateUser(id: string, input: { name: string; role: string; active: boolean }) {
  return staffAction("admin", async (db) => {
    const u = z.object({ name: Name, role: RoleSchema, active: z.boolean() }).parse(input);
    must(await db.rpc("set_staff_member", { p_user_id: z.uuid().parse(id), p_role: u.role, p_full_name: u.name, p_is_active: u.active }));
  });
}

export async function resetPassword(id: string, password: string) {
  return staffAction("admin", async (db) => {
    const p = z.object({ password: Password }).parse({ password }).password;
    const target = must(await db.from("profiles").select("id").eq("id", z.uuid().parse(id)).not("role", "is", null).maybeSingle());
    if (!target) throw new UserError("No encontramos a esa persona en el equipo.");
    const { error } = await serviceClient().auth.admin.updateUserById(target.id, { password: p });
    if (error) throw new UserError(error.code === "weak_password" ? "La contraseña es demasiado fácil de adivinar. Elegí otra." : "No pudimos cambiar la contraseña.");
  });
}

export async function changeMyPassword(input: { current: string; password: string; repeat: string }) {
  return staffAction("staff", async (db, staff) => {
    const p = z.object({ current: z.string().min(1, "Escribí tu contraseña actual.").max(200), password: Password, repeat: z.string() })
      .refine((v) => v.password === v.repeat, { path: ["repeat"], message: "Las contraseñas no coinciden." })
      .refine((v) => v.password !== v.current, { path: ["password"], message: "Elegí una contraseña distinta de la actual." }).parse(input);
    // Se comprueba con un cliente aparte para no tocar la sesión abierta.
    const probe = createClient(supabaseUrl(), supabaseAnonKey(), { auth: { persistSession: false, autoRefreshToken: false } });
    const check = await probe.auth.signInWithPassword({ email: staff.email, password: p.current });
    if (check.error) throw new UserError(check.error.status === 429 ? "Demasiados intentos. Esperá unos minutos." : "La contraseña actual no es correcta.");
    await probe.auth.signOut({ scope: "local" });
    const { error } = await db.auth.updateUser({ password: p.password, current_password: p.current });
    if (error) {
      console.error("[users]", error.code, error.message);
      throw new UserError(error.code === "weak_password" ? "La contraseña es demasiado fácil de adivinar. Elegí otra." : error.code === "same_password" ? "Elegí una contraseña distinta de la actual." : "No pudimos cambiar la contraseña.");
    }
  });
}
