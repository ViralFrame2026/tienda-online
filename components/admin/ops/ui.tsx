import Link from "next/link";
import { ImageOff } from "lucide-react";
import Image from "next/image";

export const FormError = ({ children }: { children?: React.ReactNode }) =>
  children ? <p role="alert" className="rounded-ui bg-[#fbe5e3] px-3 py-2 text-sm font-medium text-danger">{children}</p> : null;

const NOTICE = { warn: "border-warn/40 bg-[#fbeed6] text-warn", danger: "border-danger/40 bg-[#fbe5e3] text-danger", info: "border-line bg-paper text-ink" } as const;
export const Notice = ({ tone = "info", children, className = "" }: { tone?: keyof typeof NOTICE; children: React.ReactNode; className?: string }) => (
  <div className={`rounded-ui border px-4 py-3 text-sm ${NOTICE[tone]} [&_a]:font-semibold [&_a]:underline ${className}`}>{children}</div>
);

/** Pestañas que son enlaces: el filtro queda en la URL. */
export function LinkTabs({ label, tabs }: { label: string; tabs: { href: string; label: string; count?: number; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="mb-4 overflow-x-auto border-b border-line">
      <ul className="flex min-w-max gap-1">
        {tabs.map((t) => (
          <li key={t.label}>
            <Link href={t.href} scroll={false} aria-current={t.active ? "page" : undefined}
              className={`-mb-px flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm whitespace-nowrap ${t.active ? "border-ink font-bold" : "border-transparent font-medium text-graphite hover:text-ink"}`}>
              {t.label}{t.count !== undefined && <span className="nums text-xs font-semibold text-graphite">{t.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Thumb({ src, size = 56 }: { src: string | null; size?: number }) {
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-ui bg-mist" style={{ width: size, height: size * 1.25 }}>
      {src ? <Image src={src} alt="" fill sizes={`${size}px`} className="object-cover" /> : <ImageOff aria-hidden className="absolute inset-0 m-auto size-5 text-graphite" />}
    </span>
  );
}

/** Pares dato/valor. Los vacíos se muestran como "Sin dato" para que se note lo que falta. */
export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-3 text-sm">
      {items.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-graphite">{k}</dt><dd className="font-medium break-words whitespace-pre-line">{v || <span className="font-normal text-graphite">Sin dato</span>}</dd></div>)}
    </dl>
  );
}

export function LoadingPanel() {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse">
      <div className="mb-6 h-8 w-48 rounded-ui bg-line" />
      <div className="mb-4 h-11 rounded-ui bg-line/60" />
      <div className="grid gap-px overflow-hidden rounded-ui border border-line bg-line">{Array.from({ length: 7 }, (_, i) => <div key={i} className="h-16 bg-paper" />)}</div>
    </div>
  );
}
