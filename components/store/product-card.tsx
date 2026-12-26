import Image from "next/image";
import Link from "next/link";
import type { ProductCard as Card } from "@/lib/catalog";
import { discountPercent, formatARS } from "@/lib/format";

const tag = "rounded-ui px-2 py-1 text-xs leading-none font-bold";

export function ProductCard({ p, sizes, eager, heading: H = "h2" }: { p: Card; sizes: string; eager?: boolean; heading?: "h2" | "h3" }) {
  const [first, second] = p.images;
  const state = p.is_upcoming ? { text: "Próximo ingreso", tone: "bg-paper text-ink" }
    : !p.in_stock ? { text: "Agotado", tone: "bg-paper text-ink" }
    : p.on_sale ? { text: `-${discountPercent(p.list_price, p.price)}%`, tone: "bg-accent text-on-accent" }
    : p.is_new ? { text: "Nuevo", tone: "bg-ink text-on-ink" } : null;
  return (
    <article className="group relative">
      <div className="relative aspect-4/5 overflow-hidden rounded-ui bg-mist">
        {first ? (
          <>
            <Image src={first.url} alt={first.alt || p.name} fill sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined}
              className={`object-cover ${!p.in_stock && !p.is_upcoming ? "opacity-60" : ""}`} />
            {second && <Image src={second.url} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100 max-md:hidden" />}
          </>
        ) : <span className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-graphite">Sin foto por ahora</span>}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {state && <span className={`nums ${tag} ${state.tone}`}>{state.text}</span>}
        </div>
        {p.is_demo && <span className={`absolute bottom-2 left-2 ${tag} bg-paper text-ink`}>Demostración</span>}
      </div>
      <div className="pt-3">
        <H className="leading-snug font-semibold">
          <Link href={`/producto/${p.slug}`} className="underline-offset-4 group-hover:underline after:absolute after:inset-0">{p.name}</Link>
        </H>
        <p className="nums mt-0.5 flex flex-wrap items-baseline gap-x-2">
          {p.on_sale && <span className="sr-only">Precio promocional: </span>}
          <span className={p.on_sale ? "font-bold text-accent" : ""}>{formatARS(p.price)}</span>
          {p.on_sale && <s className="text-sm text-graphite"><span className="sr-only">Precio anterior: </span>{formatARS(p.list_price)}</s>}
        </p>
        {p.colors.length > 1 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Colores">
            {p.colors.map((c) => <li key={c.name} className="size-3.5 rounded-full border border-field" style={{ backgroundColor: c.hex }}><span className="sr-only">{c.name}</span></li>)}
          </ul>
        )}
        {p.in_stock && p.sizes.length > 0 && <p className="mt-1.5 text-sm text-graphite"><span className="sr-only">Talles con stock: </span>{p.sizes.join(" · ")}</p>}
      </div>
    </article>
  );
}

/** Grilla de portada: se acomoda a la cantidad de productos para no dejar huecos. */
export function ShowcaseGrid({ items, columns }: { items: Card[]; columns?: string }) {
  const cols = columns ?? (items.length % 3 === 0 && items.length % 4 !== 0 ? "md:grid-cols-3" : "md:grid-cols-4");
  const odd = items.length % 2 === 1;
  return (
    <ul className={`grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-4 ${cols}`}>
      {items.map((p, i) => (
        <li key={p.id} className={odd && i === 0 ? "max-md:col-span-2" : ""}>
          <ProductCard p={p} heading="h3" sizes={`(min-width: 48rem) ${cols.includes("4") ? 25 : 33}vw, ${odd && i === 0 ? 100 : 50}vw`} />
        </li>
      ))}
    </ul>
  );
}
