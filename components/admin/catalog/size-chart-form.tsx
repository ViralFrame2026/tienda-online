"use client";
import { useState } from "react";
import { FormError } from "@/components/admin/catalog/parts";
import { useAction } from "@/components/admin/catalog/use-action";
import { Card } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Checkbox, controlClass, Input, Textarea } from "@/components/ui/field";
import { saveSizeChart } from "@/lib/admin/catalog-actions";
import type { Option } from "@/lib/admin/catalog-shared";
import type { Tables } from "@/lib/database.types";
import { MEASUREMENT_HELP, MEASUREMENT_LABEL, MEASUREMENTS, type Measurement } from "@/lib/domain";

type Chart = Tables<"size_charts"> & { rows: { size_id: string; measurement: string; value_cm: number }[] };

export function SizeChartForm({ chart, sizes }: { chart: Chart | null; sizes: Option[] }) {
  const { run, pending, fields: err, error, router } = useAction();
  const [v, setV] = useState({
    name: chart?.name ?? "", garment_type: chart?.garment_type ?? "", notes: chart?.notes ?? "", is_example: chart?.is_example ?? false, is_visible: chart?.is_visible ?? true,
    measurements: (chart?.measurements ?? ["chest_width", "total_length"]) as Measurement[],
    values: Object.fromEntries((chart?.rows ?? []).map((r) => [`${r.size_id}:${r.measurement}`, String(r.value_cm).replace(".", ",")])) as Record<string, string>,
  });
  const set = (change: Partial<typeof v>) => setV((x) => ({ ...x, ...change }));
  const active = MEASUREMENTS.filter((m) => v.measurements.includes(m));
  const cellErrors = Object.entries(err).filter(([k]) => k.includes(":"));

  return (
    <form noValidate className="grid gap-6" onSubmit={(e) => {
      e.preventDefault();
      run(() => saveSizeChart(chart?.id ?? null, v), { success: "Guía guardada", form: e.currentTarget, onOk: () => router.push("/admin/medidas") });
    }}>
      <Card title="Datos de la guía"><div className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Nombre" required maxLength={80} value={v.name} error={err.name} hint="Lo ves vos al elegirla en un producto." onChange={(e) => set({ name: e.target.value })} />
          <Input label="Tipo de prenda" required maxLength={80} value={v.garment_type} error={err.garment_type} hint="Por ejemplo: remera, buzo o pantalón." onChange={(e) => set({ garment_type: e.target.value })} />
        </div>
        <Textarea label="Notas para el cliente" rows={3} maxLength={1000} value={v.notes} error={err.notes} hint="Por ejemplo: puede haber una diferencia de 1 a 2 cm." onChange={(e) => set({ notes: e.target.value })} />
        <div>
          <Checkbox label="Son medidas de ejemplo" checked={v.is_example} onChange={(e) => set({ is_example: e.target.checked })}
            hint="Marca que estos números no son reales. Destildalo recién cuando cargues las medidas tomadas sobre tus prendas: mientras esté tildado, la guía se muestra como ejemplo, se oculta al apagar los datos de demostración y se borra junto con ellos." />
          <Checkbox label="Visible en la tienda" checked={v.is_visible} onChange={(e) => set({ is_visible: e.target.checked })} />
        </div>
      </div></Card>

      <Card title="Qué se mide">
        <fieldset aria-describedby={err.measurements ? "err-medidas" : undefined}>
          <legend className="sr-only">Medidas que aplican a esta prenda</legend>
          <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {MEASUREMENTS.map((m) => <Checkbox key={m} label={MEASUREMENT_LABEL[m]} hint={MEASUREMENT_HELP[m]} checked={v.measurements.includes(m)}
              onChange={(e) => set({ measurements: e.target.checked ? [...v.measurements, m] : v.measurements.filter((x) => x !== m) })} />)}
          </div>
          {err.measurements && <p id="err-medidas" role="alert" className="mt-2 text-sm font-medium text-danger">{err.measurements}</p>}
        </fieldset>
      </Card>

      <Card title="Medidas en centímetros">
        <p className="mb-4 text-sm text-graphite">Medí la prenda apoyada y sin estirar. Podés usar coma o punto, con un decimal. Dejá vacíos los talles que no usás.</p>
        <div className="grid gap-3">
          <FormError text={err.values ?? (cellErrors.length ? `${cellErrors.length === 1 ? "Hay una medida" : `Hay ${cellErrors.length} medidas`} con formato inválido. ${cellErrors[0]![1]}` : "")} />
          {active.length === 0 ? <p className="text-sm text-graphite">Elegí primero qué se mide.</p> : (
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de medidas">
              <table className="border-collapse text-sm">
                <thead><tr><th scope="col" className="sticky left-0 bg-paper py-2 pr-4 text-left font-semibold">Talle</th>{active.map((m) => <th key={m} scope="col" className="min-w-28 px-1.5 py-2 text-left align-bottom font-semibold">{MEASUREMENT_LABEL[m]}</th>)}</tr></thead>
                <tbody>{sizes.map((s) => (
                  <tr key={s.id}>
                    <th scope="row" className="sticky left-0 bg-paper py-1.5 pr-4 text-left font-semibold">{s.name}</th>
                    {active.map((m) => {
                      const key = `${s.id}:${m}`;
                      return <td key={m} className="px-1.5 py-1.5"><input value={v.values[key] ?? ""} inputMode="decimal" maxLength={6} aria-label={`${MEASUREMENT_LABEL[m]}, talle ${s.name}, en centímetros`} aria-invalid={Boolean(err[key])}
                        onChange={(e) => set({ values: { ...v.values, [key]: e.target.value } })} className={`${controlClass} nums min-h-11 min-w-24`} /></td>;
                    })}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {error && <p className="text-sm font-medium text-danger">{Object.keys(err).length ? "Revisá los campos marcados." : error}</p>}
        <Button type="submit" pending={pending}>Guardar guía</Button>
      </div>
    </form>
  );
}
