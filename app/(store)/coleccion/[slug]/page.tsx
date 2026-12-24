import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Listing, listingMeta } from "@/components/store/listing";
import type { RawParams } from "@/components/store/listing-params";
import { PageHead } from "@/components/store/page-head";
import { excerpt, pageMeta } from "@/components/store/seo";
import { getCollections } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<RawParams> };
async function load(params: Props["params"]) {
  const { slug } = await params;
  const item = (await getCollections()).find((c) => c.slug === slug);
  return item ? { item, scope: { path: `/coleccion/${slug}`, collection: item } } : null;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const found = await load(params);
  if (!found) return {};
  return pageMeta({ title: found.item.name, description: excerpt(found.item.description), image: found.item.image_url, ...(await listingMeta(found.scope, await searchParams)) });
}

export default async function Coleccion({ params, searchParams }: Props) {
  const found = await load(params);
  if (!found) notFound();
  const { item, scope } = found;
  return (
    <>
      <PageHead title={item.name} intro={item.description} crumbs={[{ name: "Productos", href: "/productos" }, { name: item.name, href: scope.path }]} />
      <div className="shell pt-8 pb-20"><Listing scope={scope} raw={await searchParams} /></div>
    </>
  );
}
