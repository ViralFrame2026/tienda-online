import Link from "next/link";
import { NewsletterForm } from "@/components/store/forms";
import { formatPhone, WhatsAppLink } from "@/components/store/whatsapp";
import type { Category, Settings } from "@/lib/catalog";

const linkClass = "inline-flex min-h-11 items-center py-1.5 leading-snug underline-offset-4 hover:underline md:min-h-9";

export function Footer({ settings: s, categories, pages }: { settings: Settings; categories: Category[]; pages: { slug: string; title: string }[] }) {
  const social = ([["Instagram", s.instagram_url], ["Facebook", s.facebook_url], ["TikTok", s.tiktok_url], ["YouTube", s.youtube_url]] as const).filter(([, url]) => url);
  return (
    <footer className="store-footer on-dark bg-ink pb-[var(--hud)] text-on-ink">
      <div className="shell grid grid-cols-2 gap-x-8 gap-y-10 py-12 md:py-16 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div className="max-lg:col-span-2">
          <p className="display text-3xl break-words">{s.brand_name}</p>
          {s.tagline && <p className="mt-2">{s.tagline}</p>}
          {s.newsletter_enabled && (
            <section aria-labelledby="novedades" className="mt-8 max-w-md">
              <h2 id="novedades" className="mb-3 font-bold">Enterate cuando entran prendas nuevas</h2>
              <NewsletterForm />
            </section>
          )}
        </div>
        <nav aria-labelledby="pie-tienda">
          <h2 id="pie-tienda" className="mb-2 font-bold">Tienda</h2>
          <ul>
            <li><Link href="/productos" className={linkClass}>Todos los productos</Link></li>
            {categories.map((c) => <li key={c.id}><Link href={`/categoria/${c.slug}`} className={linkClass}>{c.name}</Link></li>)}
          </ul>
        </nav>
        <nav aria-labelledby="pie-ayuda">
          <h2 id="pie-ayuda" className="mb-2 font-bold">Ayuda</h2>
          <ul>
            <li><Link href="/guia-de-talles" className={linkClass}>Guía de talles</Link></li>
            {pages.map((p) => <li key={p.slug}><Link href={`/${p.slug}`} className={linkClass}>{p.title}</Link></li>)}
          </ul>
        </nav>
        <div className="max-lg:col-span-2">
          <h2 className="mb-2 font-bold">Contacto</h2>
          <ul>
            <li><WhatsAppLink number={s.whatsapp_number} text={s.whatsapp_float_message} className={`${linkClass} nums gap-2`}>{formatPhone(s.whatsapp_number)}</WhatsAppLink></li>
            {s.contact_email && <li><a href={`mailto:${s.contact_email}`} className={`${linkClass} break-all`}>{s.contact_email}</a></li>}
            {s.contact_address && <li className="py-1.5">{s.contact_address}</li>}
            {s.business_hours && <li className="py-1.5 whitespace-pre-line">{s.business_hours}</li>}
            {social.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer" className={linkClass}>{name}</a></li>)}
          </ul>
          <Link href="/arrepentimiento" className="mt-4 inline-flex min-h-11 items-center rounded-ui border border-on-ink px-4 font-semibold hover:bg-on-ink hover:text-ink">Botón de arrepentimiento</Link>
        </div>
      </div>
      <div className="shell pb-8 text-sm">
        <p className="max-w-[calc(100%-5rem)] border-t border-current/30 pt-5">
          {[s.legal_name || s.brand_name, s.tax_id && `CUIT ${s.tax_id}`, "Precios en pesos argentinos"].filter(Boolean).join(" · ")}
        </p>
      </div>
    </footer>
  );
}
