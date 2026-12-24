import { ExternalLink, Plus } from "lucide-react";
import Link from "next/link";
import { Badge, EmptyState, PageHeader, Table, Td } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { must } from "@/lib/action";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";

export const metadata = { title: "Páginas" };

export default async function PagesPage() {
  await requireStaff("admin");
  const pages = must(await (await sessionClient()).from("pages").select("slug,title,is_published,updated_at").order("sort_order").order("title")) ?? [];
  const create = <Link href="/admin/paginas/nueva" className={buttonClass()}><Plus aria-hidden className="size-4" />Nueva página</Link>;
  return (
    <>
      <PageHeader title="Páginas" description="Políticas, preguntas frecuentes y contenido institucional. Los textos iniciales son una base: revisalos antes de vender." actions={create} />
      {pages.length === 0 ? <EmptyState title="No hay páginas" action={create} /> : (
        <Table label="Páginas" head={["Página", "Estado", "Actualizada", <span key="v" className="sr-only">Ver</span>]}>
          {pages.map((p) => (
            <tr key={p.slug} className="hover:bg-mist/60">
              <Td><Link href={`/admin/paginas/${p.slug}`} className="font-bold underline underline-offset-4">{p.title}</Link><span className="block text-xs text-graphite">/{p.slug}</span></Td>
              <Td>{p.is_published ? <Badge tone="ok">Publicada</Badge> : <Badge>Oculta</Badge>}</Td>
              <Td className="nums whitespace-nowrap text-graphite">{formatDate(p.updated_at)}</Td>
              <Td className="text-right">{p.is_published && <a href={`/${p.slug}`} target="_blank" rel="noopener" aria-label={`Ver ${p.title} en la tienda`} className="inline-grid size-11 place-items-center rounded-ui hover:bg-mist"><ExternalLink aria-hidden className="size-4" /></a>}</Td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
