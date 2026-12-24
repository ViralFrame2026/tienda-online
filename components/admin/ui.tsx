import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/lib/domain";

export function PageHeader({ title, description, actions, back }: { title: string; description?: string; actions?: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && <Link href={back.href} className="mb-1 inline-flex min-h-9 items-center gap-1 text-sm text-graphite hover:text-ink"><ChevronLeft aria-hidden className="size-4" />{back.label}</Link>}
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-sm text-graphite">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ title, actions, children, className = "" }: { title?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-ui border border-line bg-paper p-5 ${className}`}>
      {(title || actions) && <div className="mb-4 flex items-center justify-between gap-3">{title && <h2 className="font-bold">{title}</h2>}{actions}</div>}
      {children}
    </section>
  );
}

const TONES = { neutral: "bg-mist text-ink", ok: "bg-[#e2f2e8] text-ok", warn: "bg-[#fbeed6] text-warn", danger: "bg-[#fbe5e3] text-danger", dark: "bg-ink text-on-ink" } as const;
export type Tone = keyof typeof TONES;
export const Badge = ({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) => (
  <span className={`inline-flex items-center rounded-ui px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>{children}</span>
);
const STATUS_TONE: Record<OrderStatus, Tone> = { pending: "warn", confirmed: "dark", preparing: "neutral", ready: "neutral", shipped: "neutral", delivered: "ok", cancelled: "danger" };
export const StatusBadge = ({ status }: { status: string }) => <Badge tone={STATUS_TONE[status as OrderStatus] ?? "neutral"}>{ORDER_STATUS_LABEL[status as OrderStatus] ?? status}</Badge>;

/** Tabla con scroll propio: la página nunca se desplaza en horizontal. `head`: encabezados; hijos: <tr> con <Td>. */
export function Table({ head, children, label }: { head: React.ReactNode[]; children: React.ReactNode; label: string }) {
  return (
    <div className="overflow-x-auto rounded-ui border border-line bg-paper" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full border-collapse text-sm">
        <thead><tr className="border-b border-line bg-mist text-left">{head.map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-line [&>tr:last-child]:border-0">{children}</tbody>
      </table>
    </div>
  );
}
export const Td = ({ children, className = "", ...rest }: React.TdHTMLAttributes<HTMLTableCellElement>) => <td className={`px-4 py-3 align-middle ${className}`} {...rest}>{children}</td>;

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 rounded-ui border border-dashed border-field px-6 py-14 text-center">
      <p className="font-bold">{title}</p>
      {text && <p className="max-w-prose text-sm text-graphite">{text}</p>}
      {action}
    </div>
  );
}

/** Paginación por ?pagina=N que conserva el resto de los parámetros. */
export function Pagination({ page, pages, params, path }: { page: number; pages: number; params: Record<string, string | undefined>; path: string }) {
  if (pages <= 1) return null;
  const href = (n: number) => `${path}?${new URLSearchParams(Object.entries({ ...params, pagina: String(n) }).filter((e): e is [string, string] => Boolean(e[1])))}`;
  const cls = "inline-flex min-h-11 items-center gap-1 rounded-ui border border-line px-3 text-sm font-semibold hover:bg-mist";
  return (
    <nav aria-label="Paginación" className="mt-4 flex items-center justify-between gap-3">
      {page > 1 ? <Link className={cls} href={href(page - 1)}><ChevronLeft aria-hidden className="size-4" />Anterior</Link> : <span />}
      <span className="nums text-sm text-graphite">Página {page} de {pages}</span>
      {page < pages ? <Link className={cls} href={href(page + 1)}>Siguiente<ChevronRight aria-hidden className="size-4" /></Link> : <span />}
    </nav>
  );
}
