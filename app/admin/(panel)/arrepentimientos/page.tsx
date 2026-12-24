import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { LinkTabs } from "@/components/admin/ops/ui";
import { Badge, EmptyState, PageHeader, Pagination } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { must } from "@/lib/action";
import { normalizePhone, pageParam, param, withParams, type SearchParams } from "@/lib/admin/ops-utils";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";
import { whatsappUrl } from "@/lib/whatsapp";
import { setResolved } from "./actions";

export const metadata = { title: "Arrepentimientos" };
const PATH = "/admin/arrepentimientos";
const PER_PAGE = 20;

export default async function WithdrawalsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const sp = await searchParams;
  const estado = ["resueltos", "todos"].includes(param(sp.estado)) ? param(sp.estado) : "";
  const page = pageParam(sp.pagina);
  const db = await sessionClient();
  const count = (resolved: boolean) => db.from("withdrawal_requests").select("id", { count: "exact", head: true }).eq("is_resolved", resolved);
  let b = db.from("withdrawal_requests").select("*", { count: "exact" });
  if (estado !== "todos") b = b.eq("is_resolved", estado === "resueltos");
  const [list, open, done, settings] = await Promise.all([b.order("created_at", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1), count(false), count(true), getSettings()]);
  if (list.error?.code === "PGRST103" && page > 1) redirect(withParams(PATH, { estado }));
  const rows = must(list) ?? [];
  must(open); must(done);
  const codes = [...new Set(rows.map((r) => r.order_code).filter(Boolean))];
  const orders = codes.length ? must(await db.from("orders").select("id,code").in("code", codes)) ?? [] : [];
  const orderId = new Map(orders.map((o) => [o.code, o.id]));
  const [n, m] = [open.count ?? 0, done.count ?? 0];
  return (
    <>
      <PageHeader title="Arrepentimientos" description="Solicitudes del botón de arrepentimiento. En las ventas a distancia, el comprador puede revocar la compra dentro de los 10 días corridos." />
      <LinkTabs label="Solicitudes por estado" tabs={[{ href: PATH, label: "Por resolver", count: n, active: !estado }, { href: `${PATH}?estado=resueltos`, label: "Resueltas", count: m, active: estado === "resueltos" }, { href: `${PATH}?estado=todos`, label: "Todas", count: n + m, active: estado === "todos" }]} />
      {rows.length === 0 ? <EmptyState title={estado === "resueltos" ? "No hay solicitudes resueltas" : estado ? "No hay solicitudes" : "No hay solicitudes por resolver"} /> : (
        <ul className="grid gap-3">
          {rows.map((r) => {
            const id = orderId.get(r.order_code);
            const phone = r.contact.includes("@") ? null : normalizePhone(r.contact);
            const text = `Hola! Te escribimos de ${settings.brand_name} por tu solicitud de arrepentimiento ${r.code}.`;
            return (
              <li key={r.id} className="grid gap-4 rounded-ui border border-line bg-paper p-5 text-sm sm:grid-cols-[minmax(0,1fr)_auto]">
                <div className="grid min-w-0 gap-2">
                  <p className="flex flex-wrap items-center gap-2"><span className="font-bold break-words">{r.full_name}</span><Badge tone={r.is_resolved ? "ok" : "warn"}>{r.is_resolved ? "Resuelta" : "Por resolver"}</Badge></p>
                  <p className="nums text-xs text-graphite">Trámite {r.code} · {formatDateTime(r.created_at)}</p>
                  <p className="break-words">{r.contact}</p>
                  <p>{id ? <Link href={`/admin/pedidos/${id}`} className="font-semibold underline underline-offset-4">Pedido #{r.order_code}</Link> : r.order_code ? <span>Código indicado: <span className="break-all">{r.order_code}</span> <span className="text-graphite">(no existe un pedido con ese código)</span></span> : <span className="text-graphite">No indicó código de pedido</span>}</p>
                  {r.message && <p className="max-w-prose border-l-2 border-line pl-3 break-words whitespace-pre-line">{r.message}</p>}
                </div>
                <div className="flex flex-wrap content-start gap-2 sm:grid sm:justify-items-stretch">
                  <ActionButton size="sm" className="min-h-11" variant={r.is_resolved ? "ghost" : "primary"} action={setResolved.bind(null, r.id, !r.is_resolved)} success={r.is_resolved ? "Solicitud reabierta" : "Solicitud resuelta"}>{r.is_resolved ? "Reabrir" : "Marcar como resuelta"}</ActionButton>
                  {phone && <a href={whatsappUrl(phone, text)} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "outline", size: "sm", className: "min-h-11" })}>Escribir por WhatsApp</a>}
                  {/^[^@\s]+@[^@\s]+$/.test(r.contact) && <a href={`mailto:${encodeURIComponent(r.contact)}?subject=${encodeURIComponent(`Solicitud de arrepentimiento ${r.code}`)}`} className={buttonClass({ variant: "outline", size: "sm", className: "min-h-11" })}>Escribir por email</a>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} pages={Math.ceil((list.count ?? 0) / PER_PAGE)} params={{ estado }} path={PATH} />
    </>
  );
}
