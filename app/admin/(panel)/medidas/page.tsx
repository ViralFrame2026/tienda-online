import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { FlagSwitch, OrderButtons } from "@/components/admin/catalog/parts";
import { Badge, EmptyState, PageHeader } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/button";
import { must } from "@/lib/action";
import { deleteSizeChart } from "@/lib/admin/catalog-actions";
import { requireStaff } from "@/lib/auth";
import { MEASUREMENT_LABEL, type Measurement } from "@/lib/domain";
import { sessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Guías de medidas" };

export default async function SizeChartsPage() {
  await requireStaff("admin");
  const db = await sessionClient();
  const charts = must(await db.from("size_charts").select("id,name,garment_type,measurements,is_example,is_visible,products(count)").order("sort_order").order("name"))!;
  const ids = charts.map((c) => c.id);
  const create = <Link href="/admin/medidas/nueva" className={buttonClass()}>Nueva guía</Link>;
  return (
    <>
      <PageHeader title="Guías de medidas" description="Una tabla en centímetros por tipo de prenda. Se muestra en los productos que la tengan asignada." actions={create} />
      {charts.length === 0 ? <EmptyState title="Todavía no hay guías" text="Medí una prenda de cada talle y cargá los centímetros: ayuda a que el cliente elija bien." action={create} /> : (
        <ul className="divide-y divide-line rounded-ui border border-line bg-paper" aria-label="Guías de medidas">
          {charts.map((c, i) => {
            const uses = c.products[0]?.count ?? 0;
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 sm:flex-nowrap">
                <OrderButtons table="size_charts" ids={ids} index={i} name={c.name} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold"><span className="break-words">{c.name}</span>{c.is_example && <Badge tone="warn">Medidas de ejemplo</Badge>}</p>
                  <p className="text-sm text-graphite">{[c.garment_type, uses === 1 ? "1 producto" : `${uses} productos`].filter(Boolean).join(" · ")}</p>
                  <p className="text-sm text-graphite">{c.measurements.map((m) => MEASUREMENT_LABEL[m as Measurement]).join(", ")}</p>
                </div>
                <div className="flex w-full flex-wrap items-center justify-end gap-1 sm:w-auto sm:flex-nowrap">
                  <FlagSwitch table="size_charts" id={c.id} column="is_visible" value={c.is_visible} label="Visible" name={c.name} />
                  <Link href={`/admin/medidas/${c.id}`} aria-label={`Editar ${c.name}`} className={buttonClass({ variant: "ghost", size: "sm" })}>Editar</Link>
                  <ActionButton variant="ghost" size="sm" className="text-danger!" aria-label={`Eliminar ${c.name}`} action={deleteSizeChart.bind(null, c.id)} success="Guía eliminada"
                    confirm={{ title: "Eliminar guía", text: `Vas a eliminar "${c.name}" con todas sus medidas. ${uses ? `${uses === 1 ? "1 producto queda" : `${uses} productos quedan`} sin guía. ` : ""}Esta acción no se puede deshacer.`, label: "Eliminar" }}>Eliminar</ActionButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
