import type { MetadataRoute } from "next";
import { getCatalogIndex, inCategory } from "@/components/store/data";
import { getCategories, getCollections, getPages } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";

export const revalidate = 60;

/** Sin productos de demostración ni listados que solo contengan esos productos. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [all, categories, collections, pages] = await Promise.all([getCatalogIndex(), getCategories(), getCollections(), getPages()]);
  const real = all.filter((p) => !p.is_demo);
  const url = (path: string) => `${siteUrl()}${path}`;
  return [
    { url: url("/") },
    ...(real.length ? [{ url: url("/productos") }] : []),
    ...categories.filter((c) => real.some((p) => inCategory(p, c))).map((c) => ({ url: url(`/categoria/${c.slug}`) })),
    ...collections.filter((c) => !c.is_demo && real.some((p) => p.collection_ids.includes(c.id))).map((c) => ({ url: url(`/coleccion/${c.slug}`) })),
    ...real.map((p) => ({ url: url(`/producto/${p.slug}`), lastModified: p.updated_at })),
    { url: url("/guia-de-talles") },
    ...pages.map((p) => ({ url: url(`/${p.slug}`), lastModified: p.updated_at })),
    { url: url("/arrepentimiento") },
  ];
}
