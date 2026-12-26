import type { SizeChart } from "@/lib/catalog";
import { MEASUREMENT_LABEL, type Measurement } from "@/lib/domain";

const cm = (n: number) => String(n).replace(".", ",");
export const hasRows = (c: Pick<SizeChart, "rows"> | null | undefined) => Boolean(c?.rows.length);

export function SizeTable({ chart }: { chart: SizeChart }) {
  const sizes = [...new Map(chart.rows.map((r) => [r.size.id, r.size])).values()].sort((a, b) => a.sort_order - b.sort_order);
  const cols = chart.measurements.filter((m) => chart.rows.some((r) => r.measurement === m));
  return (
    <div>
      {chart.is_example && <p className="mb-4 border border-warn px-3 py-2 text-sm font-semibold text-warn">MEDIDAS DE EJEMPLO. No corresponden a prendas reales.</p>}
      <div tabIndex={0} role="region" aria-label={`Medidas en centímetros: ${chart.name}`} className="overflow-x-auto">
        <table className="nums w-full border-collapse text-sm">
          <caption className="sr-only">Medidas de {chart.name} en centímetros</caption>
          <thead>
            <tr className="border-b border-ink text-left align-bottom">
              <th scope="col" className="py-2 pr-2 font-bold sm:pr-3">Talle</th>
              {cols.map((m) => <th key={m} scope="col" className="px-1 py-2 text-right leading-tight font-semibold max-sm:text-xs sm:px-2">{MEASUREMENT_LABEL[m as Measurement] ?? m}</th>)}
            </tr>
          </thead>
          <tbody>
            {sizes.map((s) => (
              <tr key={s.id} className="border-b border-line">
                <th scope="row" className="py-3 pr-3 text-left font-bold">{s.name}</th>
                {cols.map((m) => {
                  const v = chart.rows.find((r) => r.size.id === s.id && r.measurement === m)?.value_cm;
                  return <td key={m} className="px-1 py-3 text-right sm:px-2">{v == null ? <span className="text-graphite">Sin dato</span> : cm(v)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-graphite">Medidas en centímetros, tomadas sobre la prenda apoyada.{chart.notes && !chart.notes.startsWith("MEDIDAS DE EJEMPLO") ? ` ${chart.notes}` : ""}</p>
    </div>
  );
}
