import { notFound } from "next/navigation";
import { getCategories } from "@/lib/catalog";

/** Se valida acá, fuera del límite de loading.tsx, para responder 404 real y no 200 con pantalla de error. */
export default async function CategoriaLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await getCategories()).some((c) => c.slug === slug)) notFound();
  return children;
}
