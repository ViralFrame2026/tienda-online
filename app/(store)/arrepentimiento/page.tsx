import type { Metadata } from "next";
import Link from "next/link";
import { WithdrawalForm } from "@/components/store/forms";
import { PageHead } from "@/components/store/page-head";
import { pageMeta } from "@/components/store/seo";

export const generateMetadata = (): Promise<Metadata> =>
  pageMeta({ title: "Botón de arrepentimiento", description: "Pedí la revocación de una compra a distancia dentro de los 10 días corridos.", path: "/arrepentimiento" });

export default function Arrepentimiento() {
  return (
    <>
      <PageHead title="Botón de arrepentimiento" crumbs={[{ name: "Botón de arrepentimiento", href: "/arrepentimiento" }]} />
      <div className="shell grid gap-x-16 gap-y-10 pt-8 pb-20 lg:grid-cols-2">
        <div className="max-w-prose space-y-4">
          <p>Si compraste a distancia, podés revocar la compra dentro de los 10 días corridos desde que recibiste el producto o desde la celebración del contrato, lo que ocurra último. No tenés que dar explicaciones ni pagar por hacerlo.</p>
          <p>Completá el formulario y al enviarlo vas a ver un código de trámite. Guardalo: sirve para identificar tu solicitud.</p>
          <p><Link href="/cambios-y-devoluciones" className="font-semibold underline underline-offset-4">Leer cambios y devoluciones</Link></p>
        </div>
        <div className="max-w-xl"><WithdrawalForm /></div>
      </div>
    </>
  );
}
