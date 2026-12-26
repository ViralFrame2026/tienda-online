/** Palabras de relleno que nadie escribe en el nombre de una prenda. */
const FILLER = new Set(["talle", "talles", "color", "colores", "de", "del", "para", "con", "en", "el", "la", "los", "las", "un", "una"]);
export const normalize = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const words = (t: string) => normalize(t).split(/[^a-z0-9]+/).filter(Boolean);

/** "remeras" → "remera", "pantalones" → "pantalon". */
const singular = (w: string) => (w.length < 4 ? w : /[nrlsd]es$/.test(w) ? w.slice(0, -2) : w.replace(/s$/, ""));
/** Sin plural ni género: "negras" y "Negro" comparten "negr". */
const stem = (w: string) => { const s = singular(singular(w)); return s.length > 3 ? s.replace(/[oae]$/, "") : s; };

type Named = { id: string; name: string };
export type SearchTerm = { text: string; colorIds: string[]; sizeIds: string[] };

/** Cada palabra vale si está en el texto del producto o si nombra uno de sus colores o talles. */
export function searchTerms(query: string, colors: Named[], sizes: Named[]): SearchTerm[] {
  const all = words(query);
  const useful = all.filter((w) => !FILLER.has(w));
  return (useful.length ? useful : all).slice(0, 6).map((w) => ({
    text: singular(w),
    colorIds: colors.filter((c) => words(c.name).some((n) => stem(n) === stem(w))).map((c) => c.id),
    sizeIds: sizes.filter((s) => normalize(s.name) === w).map((s) => s.id),
  }));
}
