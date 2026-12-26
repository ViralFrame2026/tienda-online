import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCatalogIndex, inCategory } from "@/components/store/data";
import { ShowcaseGrid } from "@/components/store/product-card";
import { absolute, JsonLd, pageMeta } from "@/components/store/seo";
import { WhatsAppLink } from "@/components/store/whatsapp";
import { buttonClass } from "@/components/ui/button";
import { getCategories, getCollections, getSettings, searchProducts } from "@/lib/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return pageMeta({ title: s.seo_title || `${s.brand_name}${s.tagline ? ` | ${s.tagline}` : ""}`, absoluteTitle: true, path: "/" });
}

const heading = "display text-[clamp(1.75rem,4vw,3rem)]";
const more = "inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4 hover:no-underline";

function Section({ title, href, link, children }: { title: string; href: string; link: string; children: React.ReactNode }) {
  return (
    <section className="shell py-12 md:py-20">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-1 md:mb-8">
        <h2 className={heading}>{title}</h2>
        <Link href={href} className={more}>{link}</Link>
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  const [s, categories, collections, index, fresh, best, offers] = await Promise.all([
    getSettings(), getCategories(), getCollections(), getCatalogIndex(),
    searchProducts({ isNew: true, perPage: 4 }), searchProducts({ bestSellers: true, sort: "mas-vendidos", perPage: 4 }), searchProducts({ onSale: true, perPage: 4 }),
  ]);
  const featured = (await Promise.all(collections.filter((c) => c.is_featured).slice(0, 2).map(async (c) => ({ c, items: (await searchProducts({ collectionId: c.id, perPage: 3 })).items })))).filter((x) => x.items.length);
  // Cada sección aporta prendas nuevas: con un catálogo chico, la portada no repite las mismas fotos.
  const shown = new Set(fresh.items.map((p) => p.id));
  const isNews = (p: { id: string }) => !shown.has(p.id);
  const showOffers = offers.items.some(isNews);
  if (showOffers) for (const p of offers.items) shown.add(p.id);
  const highlights = featured.map(({ c, items }) => {
    const fill = items.filter(isNews);
    const list = fill.length >= 2 ? fill : [];
    for (const p of list) shown.add(p.id);
    return { c, items: list };
  }).filter((x) => x.items.length || x.c.image_url);
  const showBest = best.items.filter(isNews).length >= 2;
  const tiles = categories.filter((c) => c.image_url && index.some((r) => inCategory(r, c))).slice(0, 6);
  const linkFor = (rule: string, param: string) => {
    const c = categories.find((x) => x.rule === rule);
    return c ? `/categoria/${c.slug}` : `/productos${param}`;
  };
  const social = [s.instagram_url, s.facebook_url, s.tiktok_url, s.youtube_url].filter(Boolean);

  return (
    <>
      <JsonLd data={{ "@graph": [
        { "@type": "OnlineStore", "@id": absolute("/#marca"), name: s.brand_name, url: absolute("/"), ...(s.logo_url && { logo: absolute(s.logo_url) }), ...(s.legal_name && { legalName: s.legal_name }), ...(s.contact_email && { email: s.contact_email }), areaServed: { "@type": "Country", name: "Argentina" }, currenciesAccepted: "ARS", ...(social.length && { sameAs: social }),
          contactPoint: { "@type": "ContactPoint", contactType: "customer service", telephone: `+${s.whatsapp_number}`, areaServed: "AR", availableLanguage: "es" } },
        { "@type": "WebSite", "@id": absolute("/#sitio"), name: s.brand_name, url: absolute("/"), inLanguage: "es-AR", publisher: { "@id": absolute("/#marca") },
          potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${absolute("/productos")}?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
      ] }} />

      <section className="on-dark relative bg-ink text-on-ink">
        {s.hero_image_url && (
          <div className="relative h-[52svh] min-h-72 overflow-hidden md:h-[calc(100svh-6.5rem)] md:max-h-[56rem] md:min-h-[36rem]">
            <Image src={s.hero_image_url} alt="" fill preload fetchPriority="high" sizes="100vw" className="hero-settle object-cover" />
          </div>
        )}
        <div className={`shell py-8 md:py-10 ${s.hero_image_url ? "md:absolute md:bottom-0 md:left-0 md:mx-0 md:w-auto md:max-w-[62%] md:bg-ink md:ochava-lg md:pt-10 md:pr-12" : "md:py-32"}`}>
          <h1 className="display text-[clamp(2.75rem,7.2vw,7rem)] break-words">{s.hero_title || s.brand_name}</h1>
          <div className="mt-6 flex flex-col items-start gap-6 md:flex-row md:items-center md:gap-10">
            {s.hero_subtitle && <p className="max-w-md text-lg max-md:pr-10">{s.hero_subtitle}</p>}
            <Link href={s.hero_cta_href} className={buttonClass({ size: "lg", className: "shrink-0 bg-paper! text-ink! hover:bg-mist!" })}>{s.hero_cta_label || "Ver catálogo"}</Link>
          </div>
        </div>
      </section>

      {fresh.items.length > 0 && <Section title="Recién llegados" href={linkFor("new_arrivals", "")} link="Ver lo nuevo"><ShowcaseGrid items={fresh.items} /></Section>}

      {tiles.length > 0 && (
        <section aria-labelledby="categorias" className="pb-12 md:pb-20">
          <h2 id="categorias" className={`shell mb-6 md:mb-8 ${heading}`}>Elegí por prenda</h2>
          <ul className="no-scrollbar flex snap-x snap-mandatory gap-1 overflow-x-auto px-4 md:grid md:auto-cols-fr md:grid-flow-col md:overflow-visible md:px-0">
            {tiles.map((c) => (
              <li key={c.id} className="w-[72vw] shrink-0 snap-center md:w-auto">
                <Link href={`/categoria/${c.slug}`} className="group block">
                  <span className="relative block aspect-4/5 overflow-hidden bg-mist">
                    <Image src={c.image_url!} alt="" fill sizes={`(min-width: 48rem) ${Math.ceil(100 / tiles.length)}vw, 72vw`} className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]" />
                    <span className="display ochava absolute bottom-0 left-0 bg-paper pt-3 pr-8 pb-2 pl-4 text-2xl group-hover:bg-ink group-hover:text-on-ink md:text-3xl">{c.name}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {showOffers && (
        <section className="bg-mist">
          <div className="shell grid gap-6 py-12 md:grid-cols-12 md:py-20">
            <div className="md:sticky md:top-24 md:col-span-4 md:self-start">
              <h2 className={`${heading} text-accent`}>Con descuento</h2>
              <p className="mt-3 max-w-xs">Precios promocionales vigentes hoy en la tienda.</p>
              <Link href={linkFor("on_sale", "?oferta=1")} className={`mt-2 ${more}`}>Ver todas las ofertas</Link>
            </div>
            <div className="md:col-span-8"><ShowcaseGrid items={offers.items} columns={offers.items.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"} /></div>
          </div>
        </section>
      )}

      {highlights.map(({ c, items }) => (
        <section key={c.id} className="py-12 md:py-20">
          <div className="grid items-end gap-y-6 md:grid-cols-12">
            {c.image_url && <div className="relative aspect-4/3 md:col-span-8 md:aspect-16/9"><Image src={c.image_url} alt="" fill sizes="(min-width: 48rem) 67vw, 100vw" className="object-cover" /></div>}
            <div className={`px-4 md:px-8 ${c.image_url ? "md:col-span-4" : "shell md:col-span-12"}`}>
              <h2 className={`${heading} break-words`}>{c.name}</h2>
              {c.description && <p className="mt-3 max-w-prose text-graphite">{c.description}</p>}
              <Link href={`/coleccion/${c.slug}`} className={buttonClass({ variant: "outline", className: "mt-5" })}>Ver la colección</Link>
            </div>
          </div>
          {items.length > 0 && <div className="shell mt-8 md:mt-10"><ShowcaseGrid items={items} /></div>}
        </section>
      ))}

      {showBest && <Section title="Más vendidos" href="/productos?orden=mas-vendidos" link="Ver todos"><ShowcaseGrid items={best.items} /></Section>}

      {s.benefits.length > 0 && (
        <section aria-label="Cómo comprar" className="shell pb-12 md:pb-20">
          <ul className="grid gap-x-10 border-t border-ink md:auto-cols-fr md:grid-flow-col">
            {s.benefits.slice(0, 4).map((b) => (
              <li key={b.title} className="border-line py-5 max-md:border-b">
                <h2 className="text-lg font-bold">{b.title}</h2>
                <p className="mt-1 max-w-sm text-graphite">{b.text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="on-dark bg-accent text-on-accent">
        <div className="shell flex flex-col items-start gap-6 py-14 md:flex-row md:items-end md:justify-between md:py-20">
          <div>
            <h2 className="display text-[clamp(2.25rem,6vw,5rem)]">¿Dudás con el talle?</h2>
            <p className="mt-4 max-w-md text-lg">Mandanos un mensaje y lo vemos antes de que armes el pedido.</p>
          </div>
          <WhatsAppLink number={s.whatsapp_number} text={s.whatsapp_float_message} className={buttonClass({ size: "lg", className: "shrink-0" })}>Escribinos por WhatsApp</WhatsAppLink>
        </div>
      </section>
    </>
  );
}
