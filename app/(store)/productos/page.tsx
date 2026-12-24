import type { Metadata } from "next";
import { Listing, listingMeta } from "@/components/store/listing";
import { parseListing, type RawParams } from "@/components/store/listing-params";
import { PageHead } from "@/components/store/page-head";
import { SearchForm } from "@/components/store/search";
import { pageMeta } from "@/components/store/seo";

type Props = { searchParams: Promise<RawParams> };
const SCOPE = { path: "/productos" };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const raw = await searchParams;
  const { q } = parseListing(raw);
  return pageMeta({ title: q ? `Resultados para “${q}”` : "Todos los productos", description: "Catálogo completo con talles, colores y stock actualizado. El pedido se cierra por WhatsApp.", ...(await listingMeta(SCOPE, raw)) });
}

export default async function Productos({ searchParams }: Props) {
  const raw = await searchParams;
  const { q } = parseListing(raw);
  return (
    <>
      <PageHead title={q ? `Resultados para “${q}”` : "Todos los productos"} crumbs={[{ name: "Productos", href: "/productos" }]} />
      <div className="shell pt-6 pb-20">
        <div className="mb-8 max-w-xl"><SearchForm key={q} id="busqueda-catalogo" defaultValue={q} /></div>
        <Listing scope={SCOPE} raw={raw} />
      </div>
    </>
  );
}
