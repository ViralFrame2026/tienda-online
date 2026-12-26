import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreMarkdown } from "@/components/store/markdown";
import { PageHead } from "@/components/store/page-head";
import { excerpt, faqEntries, JsonLd, pageMeta } from "@/components/store/seo";
import { formatPhone, WhatsAppLink } from "@/components/store/whatsapp";
import { buttonClass } from "@/components/ui/button";
import { getPage, getPages, getSettings } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 60;
export async function generateStaticParams() {
  return (await getPages()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPage((await params).slug);
  return p ? pageMeta({ title: p.title, description: p.seo_description || excerpt(p.content), path: `/${p.slug}` }) : {};
}

async function ContactDetails() {
  const s = await getSettings();
  const rows = ([
    ["WhatsApp", <span key="w" className="nums">{formatPhone(s.whatsapp_number)}</span>],
    ["Email", s.contact_email && <a key="e" href={`mailto:${s.contact_email}`} className="break-all underline underline-offset-4">{s.contact_email}</a>],
    ["Dirección", s.contact_address], ["Horarios", s.business_hours && <span key="h" className="whitespace-pre-line">{s.business_hours}</span>],
  ] as const).filter(([, v]) => v);
  return (
    <div className="mt-10 max-w-xl">
      <dl className="border-t border-line">
        {rows.map(([k, v]) => <div key={k} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-line py-3"><dt className="font-semibold">{k}</dt><dd className="min-w-0">{v}</dd></div>)}
      </dl>
      <WhatsAppLink number={s.whatsapp_number} text={s.whatsapp_float_message} className={buttonClass({ size: "lg", className: "mt-6" })}>Escribinos por WhatsApp</WhatsAppLink>
    </div>
  );
}

export default async function Pagina({ params }: Props) {
  const p = await getPage((await params).slug);
  if (!p) notFound();
  const faq = p.slug === "preguntas-frecuentes" ? faqEntries(p.content) : [];
  return (
    <>
      {faq.length > 0 && <JsonLd data={{ "@type": "FAQPage", mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }} />}
      <PageHead title={p.title} crumbs={[{ name: p.title, href: `/${p.slug}` }]} />
      <div className="shell pt-10 pb-20">
        <StoreMarkdown>{p.content}</StoreMarkdown>
        {p.slug === "contacto" && <ContactDetails />}
      </div>
    </>
  );
}
