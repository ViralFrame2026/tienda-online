"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

type Seen = { slug: string; name: string; image: string | null };
const KEY = "tienda-vistos-v1";
const isSeen = (x: unknown): x is Seen => {
  const s = x as Seen | null;
  return typeof s?.slug === "string" && typeof s.name === "string" && (s.image === null || typeof s.image === "string");
};
function read(): Seen[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter(isSeen) : [];
  } catch { return []; }
}

/** Últimas prendas vistas. Se guardan solo en este navegador y sin precio, que podría haber cambiado. */
export function RecentlyViewed({ current, className = "" }: { current?: Seen; className?: string }) {
  const [items, setItems] = useState<Seen[]>([]);
  const { slug, name, image } = current ?? {};
  useEffect(() => {
    const others = read().filter((x) => x.slug !== slug);
    // El navegador es la fuente: recién se puede leer después de montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(others.slice(0, 6));
    if (!slug || !name) return;
    try { localStorage.setItem(KEY, JSON.stringify([{ slug, name, image: image ?? null }, ...others].slice(0, 12))); } catch { /* sin almacenamiento: no se recuerda */ }
  }, [slug, name, image]);
  if (!items.length) return null;
  return (
    <section aria-labelledby="vistos" className={className}>
      <h2 id="vistos" className="mb-4 text-xl font-bold">Vistos recientemente</h2>
      <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
        {items.map((p) => (
          <li key={p.slug} className="w-32 shrink-0 md:w-40">
            <Link href={`/producto/${p.slug}`} prefetch={false} className="group block text-sm font-semibold underline-offset-4 hover:underline">
              <span className="relative mb-2 block aspect-4/5 overflow-hidden rounded-ui bg-mist">{p.image && <Image src={p.image} alt="" fill sizes="160px" className="object-cover" />}</span>
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
