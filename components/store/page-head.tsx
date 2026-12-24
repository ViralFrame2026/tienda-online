import { Breadcrumbs } from "@/components/store/breadcrumbs";

export function PageHead({ title, intro, crumbs }: { title: string; intro?: string; crumbs: { name: string; href: string }[] }) {
  return (
    <header className="shell pt-3">
      <Breadcrumbs items={crumbs} />
      <h1 className="display mt-4 text-[clamp(2.25rem,6vw,4.5rem)] break-words">{title}</h1>
      {intro && <p className="mt-4 max-w-prose text-lg text-graphite">{intro}</p>}
    </header>
  );
}
