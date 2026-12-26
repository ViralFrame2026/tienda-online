import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { getCatalogIndex } from "@/components/store/data";
import { ShowcaseGrid } from "@/components/store/product-card";
import { ProductView } from "@/components/store/product-view";
import { RecentlyViewed } from "@/components/store/recently-viewed";
import { absolute, excerpt, JsonLd, pageMeta } from "@/components/store/seo";
import { hasRows, SizeTable } from "@/components/store/size-table";
import { getProduct, getRelated, getSettings } from "@/lib/catalog";
import { netPrice } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;
export async function generateStaticParams() {
  return (await getCatalogIndex()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return pageMeta({
    title: p.seo_title || p.name, description: excerpt(p.seo_description || p.description || `${p.name}: colores, talles y medidas.`),
    path: `/producto/${p.slug}`, image: p.images[0]?.url, index: !p.is_demo,
  });
}

export default async function Producto({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [s, related] = await Promise.all([getSettings(), getRelated(p)]);
  const path = `/producto/${p.slug}`;
  const chart = p.size_chart && hasRows(p.size_chart) ? <SizeTable chart={p.size_chart} /> : null;
  const facts = [["Diseño", p.design?.name], ["Composición", p.composition], ["Cuidados", p.care_instructions]].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <div className="shell pt-3 pb-16">
      <Breadcrumbs items={[p.category ? { name: p.category.name, href: `/categoria/${p.category.slug}` } : { name: "Productos", href: "/productos" }, { name: p.name, href: path }]} />
      {!p.is_demo && (
        <JsonLd data={{
          "@type": "Product", name: p.name, description: excerpt(p.description || p.name, 500), url: absolute(path), productID: p.id,
          image: p.images.map((i) => absolute(i.url)), sku: p.variants[0]?.sku, color: [...new Set(p.variants.map((v) => v.color.name))].join(", "), size: [...new Set(p.variants.map((v) => v.size.name))], brand: { "@type": "Brand", name: s.brand_name }, ...(p.category && { category: p.category.name }),
          offers: { "@type": "Offer", url: absolute(path), priceCurrency: "ARS", price: p.current_price, availability: `https://schema.org/${p.in_stock && !p.is_upcoming ? "InStock" : "OutOfStock"}`, itemCondition: "https://schema.org/NewCondition", seller: { "@type": "Organization", name: s.brand_name },
            // Derecho de arrepentimiento: 10 días y sin costo (art. 34, Ley 24.240).
            hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", applicableCountry: "AR", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: 10, returnFees: "https://schema.org/FreeReturn" } },
        }} />
      )}
      <div className="mt-2">
        <ProductView
          key={p.id}
          product={{
            id: p.id, slug: p.slug, name: p.name, price: p.current_price, listPrice: p.price, onSale: p.on_sale,
            net: s.show_net_price ? netPrice(p.current_price, s.vat_rate) : null,
            isDemo: p.is_demo, isUpcoming: p.is_upcoming, inStock: p.in_stock, lowStock: p.low_stock_threshold,
            url: absolute(path), whatsapp: s.whatsapp_number, shipping: s.shipping_summary,
            images: p.images.map(({ id, url, alt, color_id }) => ({ id, url, alt, color_id })),
            variants: p.variants.map((v) => ({ id: v.id, stock: v.stock, color: { id: v.color.id, name: v.color.name, hex: v.color.hex }, size: { id: v.size.id, name: v.size.name } })),
          }}
          title={
            <>
              <h1 className="display text-[clamp(2rem,4vw,3.25rem)] break-words">{p.name}</h1>
              {p.is_demo && <p className="mt-4 border border-warn px-3 py-2 text-sm text-warn"><strong>Producto de demostración.</strong> No es mercadería real: precio, stock y medidas son de ejemplo.</p>}
            </>
          }
          sizeChart={chart}
        />
      </div>

      <div className="mt-14 grid gap-x-16 gap-y-12 md:grid-cols-2 md:mt-20">
        <section>
          <h2 className="text-xl font-bold">Sobre la prenda</h2>
          {p.description && <p className="mt-3 max-w-prose whitespace-pre-line">{p.description}</p>}
          {facts.length > 0 && (
            <dl className="mt-6 border-t border-line">
              {facts.map(([k, v]) => <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-line py-3"><dt className="font-semibold">{k}</dt><dd className="min-w-0 whitespace-pre-line">{v}</dd></div>)}
            </dl>
          )}
        </section>
        {chart && (
          <section>
            <h2 className="mb-4 text-xl font-bold">Medidas</h2>
            {chart}
            <Link href="/guia-de-talles" className="mt-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline">Cómo medir una prenda</Link>
          </section>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-16 md:mt-24">
          <h2 className="display mb-6 text-[clamp(1.75rem,4vw,3rem)] md:mb-8">También te puede gustar</h2>
          <ShowcaseGrid items={related} />
        </section>
      )}
      <RecentlyViewed className="mt-16" current={{ slug: p.slug, name: p.name, image: p.images[0]?.url ?? null }} />
    </div>
  );
}
