function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Falta la variable de entorno ${name}. Ver docs/ENVIRONMENT.md`);
  return value;
}
// Next reemplaza NEXT_PUBLIC_* en compilación: hay que nombrarlas de forma literal.
export const supabaseUrl = () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseAnonKey = () => required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** URL pública sin barra final. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  if (process.env.HOSTING_URL) return process.env.HOSTING_URL.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

/** La sesión solo se usa en el servidor: ningún script de la página puede leerla. */
export const SESSION_COOKIE = { httpOnly: true, sameSite: "lax", path: "/", secure: siteUrl().startsWith("https://") } as const;
