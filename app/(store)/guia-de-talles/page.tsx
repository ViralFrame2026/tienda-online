import type { Metadata } from "next";
import { MeasureGuide } from "@/components/store/measure-guide";
import { PageHead } from "@/components/store/page-head";
import { pageMeta } from "@/components/store/seo";
import { hasRows, SizeTable } from "@/components/store/size-table";
import { WhatsAppLink } from "@/components/store/whatsapp";
import { buttonClass } from "@/components/ui/button";
import { getSettings, getSizeCharts } from "@/lib/catalog";

export const generateMetadata = (): Promise<Metadata> =>
  pageMeta({ title: "Guía de talles", description: "Medidas en centímetros por talle y cómo medir una prenda tuya para comparar.", path: "/guia-de-talles" });

export default async function GuiaDeTalles() {
  const [all, s] = await Promise.all([getSizeCharts(), getSettings()]);
  const charts = all.filter(hasRows);
  return (
    <>
      <PageHead title="Guía de talles" intro="Medí una prenda que ya te quede bien y compará los números. Todas las medidas están en centímetros." crumbs={[{ name: "Guía de talles", href: "/guia-de-talles" }]} />
      <div className="shell pt-10 pb-20">
        {charts.length > 0 ? (
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
            {charts.map((c) => <section key={c.id}><h2 className="mb-4 text-xl font-bold">{c.name}</h2><SizeTable chart={c} /></section>)}
          </div>
        ) : <p className="max-w-prose">Todavía no publicamos las tablas. Pedinos las medidas de la prenda que te interesa.</p>}
        <h2 className="display mt-16 mb-8 text-[clamp(1.75rem,4vw,3rem)] md:mt-24">Cómo medir</h2>
        <MeasureGuide />
        <div className="mt-14 border-t border-ink pt-6">
          <p className="mb-4 text-lg font-semibold">¿Estás entre dos talles?</p>
          <WhatsAppLink number={s.whatsapp_number} text="Hola! Necesito ayuda para elegir el talle." className={buttonClass()}>Consultanos por WhatsApp</WhatsAppLink>
        </div>
      </div>
    </>
  );
}
