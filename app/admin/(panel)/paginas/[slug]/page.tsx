import { ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/admin/action-button";
import { PageEditor } from "@/components/admin/ops/page-editor";
import { PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { must } from "@/lib/action";
import { LEGAL_SLUGS } from "@/lib/admin/ops-utils";
import { requireStaff } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { sessionClient } from "@/lib/supabase/server";
import { deletePage } from "../actions";

export const metadata = { title: "Editar página" };
export default async function EditPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaff("admin");
  const { slug } = await params;
  const page = must(await (await sessionClient()).from("pages").select("*").eq("slug", slug).maybeSingle());
  if (!page) notFound();
  return (
    <>
      <PageHeader back={{ href: "/admin/paginas", label: "Páginas" }} title={page.title} description={`/${page.slug} · Actualizada el ${formatDateTime(page.updated_at)}`} actions={
        <>
          {page.is_published && <a href={`/${page.slug}`} target="_blank" rel="noopener" className={buttonClass({ variant: "outline" })}><ExternalLink aria-hidden className="size-4" />Ver en la tienda</a>}
          {!LEGAL_SLUGS.includes(page.slug) && <ActionButton variant="danger" action={deletePage.bind(null, page.slug)} success="Página eliminada" redirectTo="/admin/paginas" confirm={{ title: "Eliminar página", text: `Vamos a borrar "${page.title}" con todo su contenido. No se puede deshacer. Si solo querés que no se vea, ocultala.`, label: "Eliminar" }}>Eliminar</ActionButton>}
        </>
      } />
      <PageEditor page={page} legal={LEGAL_SLUGS.includes(page.slug)} />
    </>
  );
}
