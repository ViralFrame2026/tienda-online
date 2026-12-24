import type { Metadata } from "next";
import { Brand } from "@/components/store/brand";
import { NotFoundView } from "@/components/store/not-found-view";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = { title: "Página no encontrada" };

export default async function NotFound() {
  const s = await getSettings();
  return (
    <>
      <header className="border-b border-line"><div className="shell flex h-16 items-center"><Brand name={s.brand_name} logo={s.logo_url} /></div></header>
      <main><NotFoundView /></main>
    </>
  );
}
