import { X } from "lucide-react";
import Link from "next/link";
import { cache } from "react";
import { getCatalogIndex, inCategory } from "@/components/store/data";
import { FilterDialog, FilterSidebar, ListingProvider, ResultsRegion, SortSelect } from "@/components/store/listing-controls";
import { EMPTY, filterCount, isFiltered, listingUrl, parseListing, type Facets, type ListingState, type Option, type RawParams } from "@/components/store/listing-params";
import { ProductCard } from "@/components/store/product-card";
import { WhatsAppLink } from "@/components/store/whatsapp";
import { buttonClass } from "@/components/ui/button";
import { getCategories, getColors, getDesigns, getSettings, getSizes, searchProducts, type Category, type Collection } from "@/lib/catalog";
import { formatARS, slugify } from "@/lib/format";

export type Scope = { path: string; category?: Category; collection?: Collection };

const options = cache(async () => {
  const [categories, sizes, colors, designs] = await Promise.all([getCategories(), getSizes(), getColors(), getDesigns()]);
  return {
    categories,
    talle: sizes.map((x) => ({ id: x.id, value: slugify(x.name), label: x.name })),
    color: colors.map((x) => ({ id: x.id, value: slugify(x.name), label: x.name, hex: x.hex })),
    diseno: designs.map((x) => ({ id: x.id, value: x.slug, label: x.name })),
  };
});

/** Descarta valores que no existen, para que etiquetas, consulta y URL digan lo mismo. */
async function clean(scope: Scope, raw: RawParams): Promise<ListingState> {
  const s = parseListing(raw);
  const o = await options();
  const known = (list: Option[], values: string[]) => values.filter((v) => list.some((x) => x.value === v));
  return {
    ...s, talle: known(o.talle, s.talle), color: known(o.color, s.color), diseno: known(o.diseno, s.diseno),
    categoria: !scope.category && o.categories.some((c) => c.slug === s.categoria) ? s.categoria : "",
  };
}

async function run(scope: Scope, s: ListingState) {
  const o = await options();
  const ids = (list: (Option & { id: string })[], values: string[]) => list.filter((x) => values.includes(x.value)).map((x) => x.id);
  const query = (page: number) => searchProducts({
    search: s.q, category: scope.category ?? o.categories.find((c) => c.slug === s.categoria), collectionId: scope.collection?.id,
    sizeIds: ids(o.talle, s.talle), colorIds: ids(o.color, s.color), designIds: ids(o.diseno, s.diseno),
    minPrice: s.min ?? undefined, maxPrice: s.max ?? undefined, onlyAvailable: s.disponible, onSale: s.oferta, sort: s.orden, page,
  });
  const result = await query(s.pagina);
  if (result.items.length || s.pagina === 1) return result;
  // Página fuera de rango: se muestra la última que existe.
  const first = await query(1);
  return first.pages > 1 ? query(first.pages) : first;
}

/** Los listados filtrados, vacíos o fuera de rango no se indexan. */
export async function listingMeta(scope: Scope, raw: RawParams): Promise<{ path: string; index: boolean }> {
  const s = await clean(scope, raw);
  if (isFiltered(s)) return { path: scope.path, index: false };
  const r = await run(scope, s);
  return { path: r.page > 1 ? listingUrl(scope.path, { ...EMPTY, pagina: r.page }) : scope.path, index: r.total > 0 && r.page === s.pagina };
}

async function getFacets(scope: Scope): Promise<Facets> {
  const [rows, o] = await Promise.all([getCatalogIndex(), options()]);
  const inScope = rows.filter((r) => (!scope.category || inCategory(r, scope.category)) && (!scope.collection || r.collection_ids.includes(scope.collection.id)));
  const has = (key: "size_ids" | "color_ids", id: string) => inScope.some((r) => r[key].includes(id));
  return {
    categorias: scope.category ? [] : o.categories.filter((c) => c.rule === "manual" && inScope.some((r) => r.category_id === c.id)).map((c) => ({ value: c.slug, label: c.name })),
    talles: o.talle.filter((x) => has("size_ids", x.id)).map(({ value, label }) => ({ value, label })),
    colores: o.color.filter((x) => has("color_ids", x.id)).map(({ value, label, hex }) => ({ value, label, hex })),
    disenos: o.diseno.filter((x) => inScope.some((r) => r.design_id === x.id)).map(({ value, label }) => ({ value, label })),
  };
}

export async function Listing({ scope, raw }: { scope: Scope; raw: RawParams }) {
  const state = await clean(scope, raw);
  const [{ items, total, page, pages }, facets, o, settings] = await Promise.all([run(scope, state), getFacets(scope), options(), getSettings()]);
  const base = { ...state, pagina: 1 };
  const href = (patch: Partial<ListingState>) => listingUrl(scope.path, { ...base, ...patch });
  const label = (list: Option[], v: string) => list.find((x) => x.value === v)!.label;

  const chips = [
    ...(state.q ? [{ text: `“${state.q}”`, href: href({ q: "" }) }] : []),
    ...(state.categoria ? [{ text: o.categories.find((c) => c.slug === state.categoria)!.name, href: href({ categoria: "" }) }] : []),
    ...state.talle.map((v) => ({ text: `Talle ${label(o.talle, v)}`, href: href({ talle: state.talle.filter((x) => x !== v) }) })),
    ...state.color.map((v) => ({ text: label(o.color, v), href: href({ color: state.color.filter((x) => x !== v) }) })),
    ...state.diseno.map((v) => ({ text: `Diseño ${label(o.diseno, v)}`, href: href({ diseno: state.diseno.filter((x) => x !== v) }) })),
    ...(state.min || state.max ? [{
      text: state.min && state.max ? `${formatARS(state.min)} a ${formatARS(state.max)}` : state.min ? `Desde ${formatARS(state.min)}` : `Hasta ${formatARS(state.max!)}`,
      href: href({ min: null, max: null }),
    }] : []),
    ...(state.disponible ? [{ text: "Con stock", href: href({ disponible: false }) }] : []),
    ...(state.oferta ? [{ text: "En oferta", href: href({ oferta: false }) }] : []),
  ];
  const showFilters = total > 0 || filterCount(state) > 0;

  return (
    <ListingProvider path={scope.path} state={state}>
      <div className={showFilters ? "grid gap-x-10 lg:grid-cols-[14rem_1fr]" : ""}>
        {showFilters && <FilterSidebar facets={facets} />}
        <div className="min-w-0">
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
            {showFilters && <FilterDialog facets={facets} />}
            <p role="status" className="nums text-sm text-graphite max-lg:order-last max-lg:w-full">{total === 1 ? "1 producto" : `${total} productos`}</p>
            {showFilters && <SortSelect />}
          </div>
          {chips.length > 0 && (
            <ul aria-label="Filtros aplicados" className="mt-3 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <li key={c.text}><Link href={c.href} scroll={false} className="flex min-h-11 items-center gap-2 rounded-ui bg-mist px-3 text-sm font-medium hover:bg-line lg:min-h-9"><span className="sr-only">Quitar filtro: </span>{c.text}<X aria-hidden className="size-4" /></Link></li>
              ))}
              {chips.length > 1 && <li><Link href={listingUrl(scope.path, { ...EMPTY, orden: state.orden })} scroll={false} className="flex min-h-11 items-center px-2 text-sm font-semibold underline underline-offset-4 lg:min-h-9">Limpiar todo</Link></li>}
            </ul>
          )}
          <ResultsRegion>
            {items.length > 0 ? (
              <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-4 md:gap-y-10 2xl:grid-cols-4">
                {items.map((p, i) => <li key={p.id}><ProductCard p={p} eager={i < 2} sizes="(min-width: 90rem) 18rem, (min-width: 64rem) 26vw, (min-width: 48rem) 32vw, 48vw" /></li>)}
              </ul>
            ) : (
              <div className="mt-6 border-t border-line py-14">
                <h2 className="display text-3xl">{chips.length ? "No encontramos productos así" : "Todavía no hay productos acá"}</h2>
                <p className="mt-4 max-w-prose text-graphite">{chips.length ? "Probá quitando algún filtro o con otra palabra. También podés preguntarnos por WhatsApp." : "Mirá el resto del catálogo o preguntanos por WhatsApp."}</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href={chips.length ? scope.path : "/productos"} className={buttonClass()}>{chips.length ? "Quitar filtros" : "Ver todos los productos"}</Link>
                  <WhatsAppLink number={settings.whatsapp_number} text={settings.whatsapp_float_message} className={buttonClass({ variant: "outline" })}>Preguntar por WhatsApp</WhatsAppLink>
                </div>
              </div>
            )}
          </ResultsRegion>
          {pages > 1 && <Pagination page={page} pages={pages} href={(n) => href({ pagina: n })} />}
        </div>
      </div>
    </ListingProvider>
  );
}

function Pagination({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const cell = "nums grid min-h-11 min-w-11 place-items-center rounded-ui px-2 text-sm font-semibold";
  return (
    <nav aria-label="Páginas" className="mt-12 border-t border-line pt-5">
      <ul className="flex flex-wrap items-center gap-1">
        {page > 1 && <li><Link rel="prev" href={href(page - 1)} className={`${cell} hover:bg-mist`}>Anterior</Link></li>}
        {shown.map((n, i) => (
          <li key={n} className="flex items-center gap-1">
            {i > 0 && n - shown[i - 1]! > 1 && <span aria-hidden className="px-1 text-graphite">…</span>}
            {n === page ? <span aria-current="page" className={`${cell} bg-ink text-on-ink`}><span className="sr-only">Página </span>{n}</span>
              : <Link href={href(n)} className={`${cell} hover:bg-mist`}><span className="sr-only">Página </span>{n}</Link>}
          </li>
        ))}
        {page < pages && <li><Link rel="next" href={href(page + 1)} className={`${cell} hover:bg-mist`}>Siguiente</Link></li>}
      </ul>
    </nav>
  );
}
