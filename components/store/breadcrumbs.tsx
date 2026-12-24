import Link from "next/link";
import { absolute, JsonLd } from "@/components/store/seo";

/** El último elemento es la página actual. */
export function Breadcrumbs({ items }: { items: { name: string; href: string }[] }) {
  const all = [{ name: "Inicio", href: "/" }, ...items];
  return (
    <>
      <nav aria-label="Ruta de navegación" className="text-sm">
        <ol className="flex flex-wrap items-center gap-x-2">
          {all.map((i, n) => (
            <li key={i.href} className="flex items-center gap-2">
              {n > 0 && <span aria-hidden className="text-field">/</span>}
              {n === all.length - 1
                ? <span aria-current="page" className="flex min-h-11 items-center text-graphite">{i.name}</span>
                : <Link href={i.href} className="flex min-h-11 items-center underline-offset-4 hover:underline">{i.name}</Link>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: all.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.name, item: absolute(i.href) })) }} />
    </>
  );
}
