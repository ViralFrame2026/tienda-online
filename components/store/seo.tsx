import type { Metadata } from "next";
import { getSettings } from "@/lib/catalog";
import { siteUrl } from "@/lib/env";

/** Texto plano y corto para descripciones de buscadores. */
export const excerpt = (text: string, max = 155) => {
  const t = text.replace(/[#*_>`]/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "")}…`;
};

/** Un `openGraph` definido en una ruta reemplaza por completo al del layout: acá se arma siempre entero. */
export async function pageMeta(p: { title: string; description?: string; path: string; image?: string | null; index?: boolean; absoluteTitle?: boolean }): Promise<Metadata> {
  const s = await getSettings();
  const description = p.description || s.seo_description || s.hero_subtitle || undefined;
  const image = p.image || s.hero_image_url;
  const images = image ? [image] : undefined;
  return {
    title: p.absoluteTitle ? { absolute: p.title } : p.title,
    description,
    alternates: { canonical: p.path },
    robots: p.index === false ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", locale: "es_AR", siteName: s.brand_name, title: p.title, description, url: p.path, images },
    twitter: { card: "summary_large_image", title: p.title, description, images },
  };
}

/** Pares pregunta/respuesta de una página escrita con títulos «## ¿…?». */
export function faqEntries(markdown: string): { q: string; a: string }[] {
  return markdown.split(/^##\s+/m).slice(1).map((part) => {
    const [title = "", ...body] = part.split("\n");
    return { q: title.trim(), a: excerpt(body.join(" "), 600) };
  }).filter((x) => x.q && x.a);
}

export const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${siteUrl()}${path}`);

/** JSON.stringify no escapa "<": sin esto, un nombre con "</script>" cortaría la etiqueta. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
