"use server";
import { z } from "zod";
import { must, staffAction, UserError } from "@/lib/action";
import { LEGAL_SLUGS, RESERVED_SLUGS } from "@/lib/admin/ops-utils";

const Page = z.object({
  title: z.string().trim().min(1, "Escribí un título.").max(120, "Título: máximo 120 caracteres."),
  content: z.string().max(40_000, "El contenido supera los 40.000 caracteres."),
  seo_description: z.string().trim().max(300, "Descripción: máximo 300 caracteres."),
  sort_order: z.string().trim().regex(/^\d{1,4}$/, "Orden: usá un número entre 0 y 9999.").transform(Number),
  is_published: z.boolean(),
});
const Slug = z.string().trim().min(2, "Escribí la dirección de la página.").max(100, "Dirección: máximo 100 caracteres.")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Dirección: usá minúsculas, números y guiones.")
  .refine((s) => !RESERVED_SLUGS.includes(s), "Esa dirección ya la usa la tienda. Elegí otra.");
export type PageInput = z.input<typeof Page>;

export async function createPage(slug: string, input: PageInput) {
  return staffAction("admin", async (db) => {
    const row = { slug: z.object({ slug: Slug }).parse({ slug }).slug, ...Page.parse(input) };
    const res = await db.from("pages").insert(row);
    if (res.error?.code === "23505") throw new UserError("Ya existe una página con esa dirección.");
    must(res);
    return row.slug;
  });
}

export async function updatePage(slug: string, input: PageInput) {
  return staffAction("admin", async (db) => {
    const rows = must(await db.from("pages").update(Page.parse(input)).eq("slug", z.string().parse(slug)).select("slug"));
    if (!rows?.length) throw new UserError("La página ya no existe.");
  });
}

export async function deletePage(slug: string) {
  return staffAction("admin", async (db) => {
    if (LEGAL_SLUGS.includes(slug)) throw new UserError("La tienda necesita esta página. Podés editarla, pero no eliminarla.");
    const rows = must(await db.from("pages").delete().eq("slug", z.string().parse(slug)).select("slug"));
    if (!rows?.length) throw new UserError("La página ya no existe.");
  });
}
