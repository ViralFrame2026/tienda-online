"use client";
import { useState } from "react";
import { formatARS } from "@/lib/format";

export type SalesDay = { day: string; total: number; orders: number };
const label = (d: string) => new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(d));
const short = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;
const orders = (n: number) => `${n} ${n === 1 ? "venta" : "ventas"}`;
const compact = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toLocaleString("es-AR")} M` : n >= 10_000 ? `$${(n / 1000).toLocaleString("es-AR")} mil` : formatARS(n));
/** Tope del eje: cuatro pasos redondos por encima del máximo. */
function niceMax(max: number): number {
  const step = max / 4;
  const mag = 10 ** Math.floor(Math.log10(step));
  return 4 * ([1, 2, 2.5, 5, 10].find((m) => m * mag >= step)! * mag);
}

/** Columnas por día. Una sola serie, en tinta. Se recorre con el puntero o con las flechas; la tabla repite los datos. */
export function SalesChart({ days }: { days: SalesDay[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.total));
  if (!days.length || max === 0) return <p className="grid min-h-40 place-items-center text-sm text-graphite">No hay ventas confirmadas en los últimos 30 días.</p>;
  const top = niceMax(max);
  const total = days.reduce((t, d) => t + d.total, 0);
  const cur = active === null ? null : days[active]!;
  const onKey = (e: React.KeyboardEvent) => {
    const i = active ?? days.length - 1;
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: days.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setActive(Math.min(days.length - 1, Math.max(0, to)));
  };
  return (
    <figure>
      <figcaption className="nums mb-4 text-sm"><span className="text-xl font-bold">{formatARS(total)}</span> <span className="text-graphite">en {orders(days.reduce((t, d) => t + d.orders, 0))}</span></figcaption>
      <div className="grid grid-cols-[auto_1fr] gap-x-2">
        <div aria-hidden className="nums relative h-44 w-14 text-right text-xs text-graphite">
          {[4, 2, 0].map((k) => <span key={k} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - k * 25}%` }}>{compact((top / 4) * k)}</span>)}
        </div>
        <div role="group" tabIndex={0} aria-label={`Ventas confirmadas por día. Usá las flechas para recorrer los días. ${cur ? `${label(cur.day)}: ${formatARS(cur.total)}, ${orders(cur.orders)}` : ""}`}
          onKeyDown={onKey} onFocus={() => setActive((a) => a ?? days.length - 1)} onBlur={() => setActive(null)} onPointerLeave={() => setActive(null)} className="relative h-44">
          {[0, 25, 50, 75, 100].map((y) => <span key={y} aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: `${y}%` }} />)}
          <div className="absolute inset-0 flex">
            {days.map((d, i) => (
              <div key={d.day} onPointerMove={() => setActive(i)} onPointerDown={() => setActive(i)} className="flex h-full min-w-0 flex-1 items-end justify-center px-px">
                {d.total > 0 && <span className={`w-full max-w-6 rounded-t bg-ink transition-opacity ${active !== null && active !== i ? "opacity-45" : ""}`} style={{ height: `max(2px, ${(d.total / top) * 100}%)` }} />}
              </div>
            ))}
          </div>
          {cur && (
            <div aria-hidden className="pointer-events-none absolute top-0 z-10 rounded-ui border border-line bg-paper px-3 py-2 text-xs whitespace-nowrap shadow-lg" style={active! < days.length / 2 ? { left: `calc(${((active! + 1) / days.length) * 100}% + 4px)` } : { right: `calc(${(1 - active! / days.length) * 100}% + 4px)` }}>
              <span className="nums block text-sm font-bold">{formatARS(cur.total)}</span><span className="text-graphite">{label(cur.day)} · {orders(cur.orders)}</span>
            </div>
          )}
        </div>
        <span />
        <div aria-hidden className="nums relative mt-2 h-4 text-xs text-graphite">
          {[0, 7, 14, 21, 29].filter((i) => days[i]).map((i) => <span key={i} className={`absolute ${i === 0 ? "" : i === 29 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: i === 0 ? 0 : i === 29 ? "100%" : `${((i + 0.5) / days.length) * 100}%` }}>{short(days[i]!.day)}</span>)}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{cur ? `${label(cur.day)}: ${formatARS(cur.total)}, ${orders(cur.orders)}` : ""}</p>
      <details className="mt-3 text-sm">
        <summary className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Ver los datos en una tabla</summary>
        <table className="nums mt-1 w-full max-w-md text-left">
          <thead><tr className="border-b border-line"><th scope="col" className="py-2">Día</th><th scope="col" className="py-2 text-right">Ventas</th><th scope="col" className="py-2 text-right">Importe</th></tr></thead>
          <tbody>{days.filter((d) => d.orders > 0).toReversed().map((d) => <tr key={d.day} className="border-b border-line"><td className="py-1.5">{label(d.day)}</td><td className="py-1.5 text-right">{d.orders}</td><td className="py-1.5 text-right">{formatARS(d.total)}</td></tr>)}</tbody>
        </table>
        <p className="mt-2 text-graphite">Los días que no figuran no tuvieron ventas.</p>
      </details>
    </figure>
  );
}
