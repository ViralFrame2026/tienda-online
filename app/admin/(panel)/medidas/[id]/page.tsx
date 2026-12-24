import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { SizeChartForm } from "@/components/admin/catalog/size-chart-form";
import { PageHeader } from "@/components/admin/ui";
import { must } from "@/lib/action";
import { requireStaff } from "@/lib/auth";
import { sessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Guía de medidas" };

/** /admin/medidas/nueva crea; /admin/medidas/<id> edita. */
export default async function SizeChartPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("admin");
  const { id } = await params;
  const isNew = id === "nueva";
  if (!isNew && !z.uuid().safeParse(id).success) notFound();
  const db = await sessionClient();
  const [sizes, chart] = await Promise.all([
    db.from("sizes").select("id,name").order("sort_order"),
    isNew ? null : db.from("size_charts").select("*,rows:size_measurements(size_id,measurement,value_cm)").eq("id", id).maybeSingle(),
  ]);
  const current = chart && must(chart);
  if (!isNew && !current) notFound();
  return (
    <>
      <PageHeader title={current ? current.name : "Nueva guía de medidas"} back={{ href: "/admin/medidas", label: "Guías de medidas" }} />
      <SizeChartForm chart={current ?? null} sizes={must(sizes)!} />
    </>
  );
}
