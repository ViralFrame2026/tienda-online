// Cada prueba crea sus propios productos en Supabase local y los borra al terminar.
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test as base, type Page } from "@playwright/test";
import type { Database } from "../../lib/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(url ?? "")) throw new Error("Las pruebas E2E solo corren contra Supabase local.");
export const db = createClient<Database>(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
export const PASSWORD = "Prueba-e2e-2026";

export type Shop = { run: string; name: string; slug: string; productId: string; variants: Record<string, string> };
type Fixtures = { shop: Shop; admin: string; employee: string; problems: string[] };

async function staff(role: "admin" | "employee", run: string) {
  const email = `e2e-${role}-${run}@test.local`;
  const { data, error } = await db.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  if (error) throw error;
  await db.from("profiles").update({ role, full_name: `E2E ${role}` }).eq("id", data.user.id);
  return { email, id: data.user.id };
}

export const test = base.extend<Fixtures>({
  // Cada prueba es un visitante distinto: si no, el límite antiabuso por conexión las mezcla.
  extraHTTPHeaders: async ({}, provide) => provide({ "x-real-ip": `e2e-${randomUUID()}` }),
  shop: async ({}, provide) => {
    const run = randomUUID().slice(0, 8);
    const [{ data: colors }, { data: sizes }, { data: cat }] = await Promise.all([
      db.from("colors").select("id,name").in("name", ["Negro", "Blanco"]), db.from("sizes").select("id,name").in("name", ["M", "L"]), db.from("categories").select("id").eq("slug", "remeras").single(),
    ]);
    const name = `Remera Ñandú ${run}`, slug = `tmp-e2e-${run}`;
    const { data: p, error } = await db.from("products").insert({ name, slug, price: 25000, sale_price: 20000, status: "published", category_id: cat!.id, description: "Prueba" }).select("id").single();
    if (error) throw error;
    await db.from("product_images").insert([{ product_id: p.id, url: "/demo/classic-1.webp", alt: "Frente", sort_order: 1 }, { product_id: p.id, url: "/demo/classic-2.webp", alt: "Detalle", sort_order: 2 }]);
    const variants: Record<string, string> = {};
    for (const c of colors!) for (const s of sizes!) {
      const { data: v, error: e } = await db.from("product_variants").insert({ product_id: p.id, color_id: c.id, size_id: s.id, sku: `E2E-${run.toUpperCase()}-${c.name[0]}${s.name}`, stock: c.name === "Blanco" && s.name === "L" ? 0 : 4 }).select("id").single();
      if (e) throw e;
      variants[`${c.name}-${s.name}`] = v.id;
    }
    await provide({ run, name, slug, productId: p.id, variants });
    const { data: items } = await db.from("order_items").select("order_id").eq("product_id", p.id);
    if (items?.length) await db.from("orders").delete().in("id", items.map((i) => i.order_id));
    await db.from("inventory_movements").delete().like("sku", `E2E-${run.toUpperCase()}%`);
    await db.from("products").delete().eq("id", p.id);
  },
  admin: async ({}, provide) => { const u = await staff("admin", randomUUID().slice(0, 8)); await provide(u.email); await db.auth.admin.deleteUser(u.id); },
  employee: async ({}, provide) => { const u = await staff("employee", randomUUID().slice(0, 8)); await provide(u.email); await db.auth.admin.deleteUser(u.id); },
  // Falla si la página emite errores de consola o pide recursos que no existen.
  problems: [async ({ page }, provide) => {
    const list: string[] = [];
    // Al cambiar de página, Safari y Firefox informan como error las cargas que se cortan.
    // Si una carga falla de verdad, aparece la pantalla de error y la prueba no encuentra lo que busca.
    const cancelled = (t: string) => /_rsc=\S+ due to access control checks/.test(t) || /^Failed to fetch RSC payload .*(Load failed|NetworkError)/.test(t) || t === "TypeError: Load failed";
    page.on("pageerror", (e) => { if (!cancelled(e.message)) list.push(`pageerror: ${e.message}`); });
    page.on("console", (m) => { if (m.type() === "error" && !/404|wa\.me/.test(m.text()) && !cancelled(m.text())) list.push(`console: ${m.text()}`); });
    page.on("response", (r) => { if (r.status() >= 500) list.push(`${r.status()} ${r.url()}`); });
    await provide(list);
    expect(list).toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function login(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel(/Email/).fill(email);
  await page.getByLabel(/Contraseña/).fill(PASSWORD);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.waitForURL("**/admin");
}
/** Elige color o talle con la opción centrada: en el celular, la barra de compra tapa el borde inferior. */
export async function pick(page: Page, name: string) {
  const radio = page.getByRole("radio", { name, exact: true });
  await radio.evaluate((el) => el.closest("label")!.scrollIntoView({ block: "center", behavior: "instant" }));
  await radio.check({ force: true });
}
export async function addToCart(page: Page, shop: Shop, color = "Negro", size = "L", units = 1) {
  await page.goto(`/producto/${shop.slug}`);
  await pick(page, color);
  await pick(page, size);
  for (let i = 1; i < units; i++) await page.getByRole("button", { name: "Sumar una unidad" }).click();
  await page.getByRole("button", { name: "Agregar al carrito" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("dialog", { name: /Tu carrito/ })).toBeVisible();
}
export const stockOf = async (id: string) => (await db.from("product_variants").select("stock").eq("id", id).single()).data!.stock;
export const horizontalOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
