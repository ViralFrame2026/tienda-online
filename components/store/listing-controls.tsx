"use client";
import { SlidersHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { createContext, useContext, useId, useState, useTransition } from "react";
import { filterCount, listingUrl, parseListing, SORT_LABEL, type Facets, type ListingState, type Option } from "@/components/store/listing-params";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, controlClass, Input } from "@/components/ui/field";

type Nav = { path: string; state: ListingState; pending: boolean; go: (next: ListingState) => void };
const Ctx = createContext<Nav | null>(null);
const useListing = () => useContext(Ctx)!;

export function ListingProvider({ path, state, children }: { path: string; state: ListingState; children: React.ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (next: ListingState) => start(() => router.push(listingUrl(path, { ...next, pagina: 1 }), { scroll: false }));
  return <Ctx.Provider value={{ path, state, pending, go }}>{children}</Ctx.Provider>;
}

export function ResultsRegion({ children }: { children: React.ReactNode }) {
  const { pending } = useListing();
  return <div aria-busy={pending} className={`transition-opacity ${pending ? "opacity-50" : ""}`}>{children}</div>;
}

/** Conserva el resto del estado cuando el formulario se envía sin JavaScript. */
function HiddenState({ omit }: { omit: (keyof ListingState)[] }) {
  const { state } = useListing();
  const pairs = [...new URL(listingUrl("/", { ...state, pagina: 1 }), "http://x").searchParams].filter(([k]) => !omit.includes(k as keyof ListingState));
  return <>{pairs.map(([k, v]) => <input key={`${k}=${v}`} type="hidden" name={k} value={v} />)}</>;
}

export function SortSelect() {
  const { path, state, go } = useListing();
  const id = useId();
  return (
    <form action={path} className="flex items-center gap-2">
      <HiddenState omit={["orden"]} />
      <label htmlFor={id} className="text-sm font-semibold whitespace-nowrap max-sm:sr-only">Ordenar por</label>
      <select id={id} name="orden" value={state.orden} onChange={(e) => go({ ...state, orden: e.target.value as ListingState["orden"] })} className={`${controlClass} min-h-11 w-auto`}>
        {Object.entries(SORT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <noscript><button type="submit" className={buttonClass({ variant: "outline" })}>Ordenar</button></noscript>
    </form>
  );
}

const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <fieldset className="border-t border-line pt-4 pb-5">
    <legend className="float-left mb-2 w-full font-bold">{title}</legend>
    <div className="clear-both">{children}</div>
  </fieldset>
);

/** live: cada cambio se aplica al instante (escritorio). Si no, espera el botón del panel (celular). */
function FilterForm({ facets, live, formId, onApplied }: { facets: Facets; live?: boolean; formId: string; onApplied?: () => void }) {
  const { path, state, go } = useListing();
  const url = listingUrl(path, state);
  const [synced, setSynced] = useState(url);
  const [draft, setDraft] = useState(state);
  const [price, setPrice] = useState({ min: String(state.min ?? ""), max: String(state.max ?? "") });
  if (synced !== url) { // la URL cambió desde afuera (etiquetas, atrás del navegador)
    setSynced(url);
    setDraft(state);
    setPrice({ min: String(state.min ?? ""), max: String(state.max ?? "") });
  }
  const change = (patch: Partial<ListingState>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    if (live) go(next);
  };
  const toggle = (key: "talle" | "color" | "diseno", value: string) =>
    change({ [key]: draft[key].includes(value) ? draft[key].filter((v) => v !== value) : [...draft[key], value].sort() });

  const checks = (key: "color" | "diseno", options: Option[]) => (
    <div className="grid grid-cols-2 gap-x-3 lg:grid-cols-1">
      {options.map((o) => (
        <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3 lg:min-h-9">
          <input type="checkbox" name={key} value={o.value} checked={draft[key].includes(o.value)} onChange={() => toggle(key, o.value)} className="size-5 shrink-0 accent-[var(--ink)]" />
          {o.hex && <span aria-hidden className="size-4 shrink-0 rounded-full border border-field" style={{ backgroundColor: o.hex }} />}
          <span className="text-sm">{o.label}</span>
        </label>
      ))}
    </div>
  );

  return (
    <form id={formId} action={path} onSubmit={(e) => {
      e.preventDefault();
      const { min, max } = parseListing(price);
      go({ ...draft, min, max });
      onApplied?.();
    }}>
      <HiddenState omit={["categoria", "talle", "color", "diseno", "min", "max", "disponible", "oferta"]} />
      <div className="pb-4">
        <Checkbox label="Solo con stock" name="disponible" value="1" checked={draft.disponible} onChange={() => change({ disponible: !draft.disponible })} />
        <Checkbox label="En oferta" name="oferta" value="1" checked={draft.oferta} onChange={() => change({ oferta: !draft.oferta })} />
      </div>
      {facets.categorias.length > 1 && (
        <Group title="Categoría">
          {[{ value: "", label: "Todas" }, ...facets.categorias].map((o) => (
            <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm lg:min-h-9">
              <input type="radio" name="categoria" value={o.value} checked={draft.categoria === o.value} onChange={() => change({ categoria: o.value })} className="size-5 shrink-0 accent-[var(--ink)]" />
              {o.label}
            </label>
          ))}
        </Group>
      )}
      {facets.talles.length > 0 && (
        <Group title="Talle">
          <div className="flex flex-wrap gap-2">
            {facets.talles.map((o) => (
              <label key={o.value} className="relative grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-ui border border-field px-2.5 text-sm font-semibold hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-on-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink">
                <input type="checkbox" name="talle" value={o.value} checked={draft.talle.includes(o.value)} onChange={() => toggle("talle", o.value)} className="absolute inset-0 cursor-pointer opacity-0" />
                {o.label}
              </label>
            ))}
          </div>
        </Group>
      )}
      {facets.colores.length > 0 && <Group title="Color">{checks("color", facets.colores)}</Group>}
      {facets.disenos.length > 0 && <Group title="Diseño">{checks("diseno", facets.disenos)}</Group>}
      <Group title="Precio">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Desde" name="min" inputMode="numeric" pattern="[0-9]*" maxLength={9} value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value.replace(/\D/g, "") })} />
          <Input label="Hasta" name="max" inputMode="numeric" pattern="[0-9]*" maxLength={9} value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value.replace(/\D/g, "") })} />
        </div>
        {live && <Button type="submit" variant="outline" className="mt-3 w-full">Aplicar precio</Button>}
      </Group>
    </form>
  );
}

export function FilterSidebar({ facets }: { facets: Facets }) {
  return <aside aria-label="Filtros" className="hidden lg:block"><FilterForm facets={facets} live formId="filtros-lateral" /></aside>;
}

export function FilterDialog({ facets }: { facets: Facets }) {
  const { state, path, go } = useListing();
  const [open, setOpen] = useState(false);
  const n = filterCount(state);
  return (
    <div className="lg:hidden">
      <Button variant="outline" onClick={() => setOpen(true)} aria-haspopup="dialog"><SlidersHorizontal aria-hidden className="size-4" />Filtrar{n > 0 && <span className="nums">({n})</span>}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Filtros" side="left" footer={
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" onClick={() => { setOpen(false); go({ ...parseListing({}), q: state.q, orden: state.orden }); }}>Limpiar</Button>
          <Button type="submit" form="filtros-panel">Ver resultados</Button>
        </div>
      }>
        <FilterForm key={path} facets={facets} formId="filtros-panel" onApplied={() => setOpen(false)} />
      </Dialog>
    </div>
  );
}
