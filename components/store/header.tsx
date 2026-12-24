import Link from "next/link";
import { CartButton } from "@/components/cart/cart-button";
import { Brand } from "@/components/store/brand";
import { MobileMenu } from "@/components/store/mobile-menu";
import { SearchButton } from "@/components/store/search";
import type { Category, Settings } from "@/lib/catalog";

export function Header({ settings: s, categories }: { settings: Settings; categories: Category[] }) {
  const links = categories.map((c) => ({ href: `/categoria/${c.slug}`, label: c.name, sale: c.rule === "on_sale" }));
  return (
    <>
      {s.announcement_text && <aside aria-label="Aviso" className="on-dark bg-ink px-4 py-2 text-center text-sm font-medium text-on-ink">{s.announcement_text}</aside>}
      <header className="sticky top-0 z-20 border-b border-line bg-paper">
        <div className="shell flex h-16 items-center gap-2 xl:gap-8">
          <MobileMenu links={links} />
          <Brand name={s.brand_name} logo={s.logo_url} className="flex-1 xl:flex-none xl:max-w-72" />
          <nav aria-label="Categorías" className="hidden min-w-0 flex-1 xl:block">
            <ul className="flex items-center justify-center gap-1">
              {links.slice(0, 8).map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`flex min-h-11 items-center px-2 text-[0.9375rem] font-medium whitespace-nowrap underline-offset-8 hover:underline ${l.sale ? "text-accent" : ""}`}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex shrink-0 items-center">
            <SearchButton links={links} />
            <CartButton />
          </div>
        </div>
      </header>
    </>
  );
}
