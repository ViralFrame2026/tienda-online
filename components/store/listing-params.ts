import type { Sort } from "@/lib/catalog";

// La URL es el estado del listado. Este archivo es puro: lo usan servidor y navegador.
export const SORT_LABEL: Record<Sort, string> = { novedades: "Novedades", "mas-vendidos": "Más vendidos", "menor-precio": "Menor precio", "mayor-precio": "Mayor precio" };
const MAX_PRICE = 100_000_000;
const MAX_PAGE = 500;

export type ListingState = {
  q: string; categoria: string; talle: string[]; color: string[]; diseno: string[]; min: number | null; max: number | null;
  disponible: boolean; oferta: boolean; orden: Sort; pagina: number;
};
export const EMPTY: ListingState = { q: "", categoria: "", talle: [], color: [], diseno: [], min: null, max: null, disponible: false, oferta: false, orden: "novedades", pagina: 1 };
export type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const slug = (v: string) => (/^[a-z0-9-]{1,100}$/.test(v) ? v : "");
const many = (v: string | string[] | undefined) =>
  [...new Set((Array.isArray(v) ? v : [v ?? ""]).flatMap((x) => x.split(",")).map(slug).filter(Boolean))].slice(0, 20).sort();
const int = (v: string, max: number) => (/^\d{1,12}$/.test(v.trim()) ? Math.min(Number(v), max) : null);

export function parseListing(raw: RawParams): ListingState {
  let min = int(one(raw.min), MAX_PRICE) || null;
  let max = int(one(raw.max), MAX_PRICE) || null;
  if (min && max && min > max) [min, max] = [max, min];
  const orden = one(raw.orden);
  return {
    q: one(raw.q).replace(/\s+/g, " ").trim().slice(0, 80),
    categoria: slug(one(raw.categoria)), talle: many(raw.talle), color: many(raw.color), diseno: many(raw.diseno), min, max,
    disponible: one(raw.disponible) === "1", oferta: one(raw.oferta) === "1",
    orden: Object.hasOwn(SORT_LABEL, orden) ? (orden as Sort) : "novedades",
    pagina: Math.max(1, int(one(raw.pagina), MAX_PAGE) ?? 1),
  };
}

export function listingUrl(path: string, s: ListingState): string {
  const p = new URLSearchParams();
  if (s.q) p.set("q", s.q);
  if (s.categoria) p.set("categoria", s.categoria);
  for (const k of ["talle", "color", "diseno"] as const) for (const v of s[k]) p.append(k, v);
  if (s.min) p.set("min", String(s.min));
  if (s.max) p.set("max", String(s.max));
  if (s.disponible) p.set("disponible", "1");
  if (s.oferta) p.set("oferta", "1");
  if (s.orden !== "novedades") p.set("orden", s.orden);
  if (s.pagina > 1) p.set("pagina", String(s.pagina));
  const qs = p.toString();
  return qs ? `${path}?${qs}` : path;
}

export const isFiltered = (s: ListingState) =>
  Boolean(s.q || s.categoria || s.talle.length || s.color.length || s.diseno.length || s.min || s.max || s.disponible || s.oferta || s.orden !== "novedades");
export const filterCount = (s: ListingState) =>
  (s.categoria ? 1 : 0) + s.talle.length + s.color.length + s.diseno.length + (s.min || s.max ? 1 : 0) + (s.disponible ? 1 : 0) + (s.oferta ? 1 : 0);

export type Option = { value: string; label: string; hex?: string };
export type Facets = { categorias: Option[]; talles: Option[]; colores: Option[]; disenos: Option[] };
