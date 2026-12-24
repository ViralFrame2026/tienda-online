import { must } from "@/lib/action";
import { csvResponse } from "@/lib/admin/ops-utils";
import { getStaff } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";

export async function GET() {
  if ((await getStaff())?.role !== "admin") return new Response("No autorizado", { status: 403 });
  const db = await sessionClient();
  const rows: { email: string; created_at: string }[] = [];
  for (;;) {
    const chunk = must(await db.from("newsletter_subscribers").select("email,created_at").order("created_at").order("id").range(rows.length, rows.length + 999)) ?? [];
    rows.push(...chunk);
    if (chunk.length < 1000) break;
  }
  return csvResponse("suscriptores", [["Email", "Fecha de alta"], ...rows.map((r) => [r.email, formatDateTime(r.created_at)])]);
}
