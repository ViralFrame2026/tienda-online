import { Download, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { Notice } from "@/components/admin/ops/ui";
import { EmptyState, PageHeader, Pagination, Table, Td } from "@/components/admin/ui";
import { Button, buttonClass } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { must } from "@/lib/action";
import { pageParam, param, searchRegex, withParams, type SearchParams } from "@/lib/admin/ops-utils";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/catalog";
import { formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";
import { deleteSubscriber } from "./actions";

export const metadata = { title: "Suscriptores" };
const PATH = "/admin/suscriptores";
const PER_PAGE = 50;

export default async function SubscribersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff("admin");
  const sp = await searchParams;
  const q = param(sp.q);
  const page = pageParam(sp.pagina);
  const db = await sessionClient();
  let b = db.from("newsletter_subscribers").select("id,email,created_at", { count: "exact" });
  const rx = searchRegex(q);
  if (rx) b = b.filter("email", "imatch", rx);
  const [res, settings] = await Promise.all([b.order("created_at", { ascending: false }).order("id").range((page - 1) * PER_PAGE, page * PER_PAGE - 1), getSettings()]);
  if (res.error?.code === "PGRST103" && page > 1) redirect(withParams(PATH, { q }));
  const rows = must(res) ?? [];
  const total = res.count ?? 0;
  return (
    <>
      <PageHeader title="Suscriptores" description="Emails que dejaron las personas para recibir novedades. La tienda no envía correos: exportá la lista a la herramienta que uses."
        actions={total > 0 || q ? <a href={`${PATH}/exportar`} download className={buttonClass({ variant: "outline" })}><Download aria-hidden className="size-4" />Exportar CSV</a> : undefined} />
      {!settings.newsletter_enabled && <Notice className="mb-4">El formulario de novedades está apagado. Podés activarlo en <Link href="/admin/configuracion#novedades">Configuración</Link>.</Notice>}
      {(total > 0 || q) && <form action={PATH} role="search" className="mb-4 flex items-end gap-2"><div className="min-w-0 flex-1"><Input key={q} label="Buscar email" name="q" type="search" defaultValue={q} maxLength={80} /></div><Button type="submit"><Search aria-hidden className="size-4" />Buscar</Button></form>}
      {rows.length === 0 ? <EmptyState title={q ? "No encontramos ese email" : "Todavía no hay suscriptores"} text={q ? undefined : "Van a aparecer acá cuando alguien complete el formulario de novedades."} /> : (
        <>
          <Table label="Suscriptores" head={["Email", "Alta", <span key="a" className="sr-only">Acciones</span>]}>
            {rows.map((r) => (
              <tr key={r.id}>
                <Td className="max-w-52 font-medium break-all sm:max-w-none">{r.email}</Td>
                <Td className="nums text-graphite sm:whitespace-nowrap">{formatDateTime(r.created_at)}</Td>
                <Td className="text-right"><span className="inline-block text-left"><ActionButton variant="ghost" size="sm" className="min-h-11 text-danger" aria-label={`Eliminar ${r.email}`} action={deleteSubscriber.bind(null, r.id)} success="Suscriptor eliminado" confirm={{ title: "Eliminar suscriptor", text: `Vamos a borrar ${r.email} de la lista. No se puede deshacer.`, label: "Eliminar" }}><Trash2 aria-hidden className="size-4" /></ActionButton></span></Td>
              </tr>
            ))}
          </Table>
          <Pagination page={page} pages={Math.ceil(total / PER_PAGE)} params={{ q }} path={PATH} />
        </>
      )}
    </>
  );
}
