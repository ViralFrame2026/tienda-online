import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";

/** Identificador seudónimo del visitante para limitar abusos. Nunca se guarda la IP. */
export async function clientId(): Promise<string> {
  const h = await headers();
  // Encabezados que fija cada plataforma y el visitante no puede falsificar.
  const ip = (process.env.HOSTING === "netlify" ? h.get("x-nf-client-connection-ip") : h.get("x-real-ip")) ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").update(ip).digest("hex").slice(0, 32);
}
