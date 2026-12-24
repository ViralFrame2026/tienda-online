// Crea (o promueve) el primer administrador.
// Uso: node --env-file=.env.local scripts/create-admin.mjs correo@ejemplo.com ["Nombre"]
// La contraseña se lee de ADMIN_PASSWORD o se genera una y se muestra una sola vez.
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, name = ""] = process.argv.slice(2);
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_PASSWORD } = process.env;
if (!email || !url || !key) {
  console.error("Uso: node --env-file=.env.local scripts/create-admin.mjs correo@ejemplo.com [\"Nombre\"]");
  process.exit(1);
}
const password = ADMIN_PASSWORD || `${randomBytes(12).toString("base64url")}a1`;
const db = createClient(url, key, { auth: { persistSession: false } });

let id;
const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (created.error) {
  const { data } = await db.from("profiles").select("id").eq("email", email.toLowerCase()).maybeSingle();
  if (!data) { console.error("No se pudo crear el usuario:", created.error.message); process.exit(1); }
  id = data.id;
  console.log("El usuario ya existía: se le asigna el rol y se conserva su contraseña.");
} else {
  id = created.data.user.id;
  if (!ADMIN_PASSWORD) console.log(`Contraseña generada (guardala ahora): ${password}`);
}
const { error } = await db.from("profiles").update({ role: "admin", is_active: true, ...(name && { full_name: name }) }).eq("id", id);
if (error) { console.error("No se pudo asignar el rol:", error.message); process.exit(1); }
console.log(`Listo: ${email} es administrador. Ingresá en /admin/login`);
