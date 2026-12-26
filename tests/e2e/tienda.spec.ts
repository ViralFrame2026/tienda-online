import AxeBuilder from "@axe-core/playwright";
import { db, pick, expect, horizontalOverflow, test } from "./fixtures";

const PAGES = ["/", "/productos", "/categoria/remeras", "/categoria/ofertas", "/guia-de-talles", "/carrito", "/quienes-somos", "/contacto", "/preguntas-frecuentes", "/envios", "/cambios-y-devoluciones", "/privacidad", "/terminos-y-condiciones", "/arrepentimiento"];

test("todas las páginas cargan, sin scroll horizontal ni enlaces rotos", async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of PAGES) {
    const res = await page.goto(path);
    expect(res!.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), path).toHaveCount(1);
    expect(await horizontalOverflow(page), path).toBeLessThanOrEqual(0);
    for (const h of await page.locator("a[href^='/']").evaluateAll((l) => l.map((a) => a.getAttribute("href")!.split("#")[0]!))) if (h && !h.includes("tmp-e2e")) links.add(h); // sin los productos de otras pruebas en paralelo
  }
  expect(links.size).toBeGreaterThan(15);
  for (const l of links) expect((await request.get(l)).status(), l).toBeLessThan(400);
});

test("accesibilidad WCAG AA sin faltas detectables", async ({ page, shop }) => {
  for (const path of ["/", "/productos", `/producto/${shop.slug}`, "/carrito", "/arrepentimiento", "/admin/login"]) {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page: page as never }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  }
});

test("busca sin tildes, filtra y ordena", async ({ page, shop }) => {
  await page.goto(`/productos?q=${encodeURIComponent(`nandu ${shop.run}`)}`);
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(shop.name) }).first()).toBeVisible();
  await page.goto(`/productos?q=${shop.run}&min=21000`);
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(shop.name) })).toHaveCount(0);
  await page.goto("/productos?pagina=99999&orden=%27%3Bdrop&talle=%3Cscript%3E&min=-5");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("busca por color en femenino o plural y por talle", async ({ page, shop }) => {
  const found = page.getByRole("main").getByRole("link", { name: new RegExp(shop.name) });
  for (const q of ["negra", "blancas", "talle m"]) {
    await page.goto(`/productos?q=${encodeURIComponent(`${shop.run} ${q}`)}`);
    await expect(found.first(), q).toBeVisible();
  }
  await page.goto(`/productos?q=${encodeURIComponent(`${shop.run} verde`)}`);
  await expect(found).toHaveCount(0);
});

test("ficha: sin talle lo pide, y recuerda lo visto", async ({ page, shop }) => {
  await page.goto("/producto/remera-classic");
  await page.goto(`/producto/${shop.slug}`);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: /^(Agregar al carrito|Elegir talle)$/ }).filter({ visible: true }).first().click();
  await expect(page.getByText("Elegí un talle para agregarlo al carrito.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Vistos recientemente" }).getByRole("link", { name: "Remera Classic" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Categorías" }).getByRole("link", { name: "Pantalones" })).toHaveCount(0); // sin productos
});

test("catálogo para Google e Instagram: válido y sin demostración", async ({ page, request }) => {
  const res = await request.get("/catalogo.xml");
  expect(res.headers()["content-type"]).toContain("application/xml");
  const xml = await res.text();
  await page.goto("/contacto");
  expect(await page.evaluate((x) => new DOMParser().parseFromString(x, "application/xml").querySelector("parsererror")?.textContent ?? null, xml)).toBeNull();
  expect(xml).not.toContain("DEMO-");
});

test("ficha: variante agotada bloqueada, galería ampliable y consulta por WhatsApp", async ({ page, shop }) => {
  await page.goto(`/producto/${shop.slug}`);
  await pick(page, "Blanco");
  await expect(page.getByRole("radio", { name: /^L/ })).toBeDisabled();
  await pick(page, "M");
  const href = await page.getByRole("link", { name: /^Consultar/ }).filter({ visible: true }).first().getAttribute("href");
  expect(new URL(href!).searchParams.get("text")).toContain(`${shop.name}, color Blanco, talle M`);
  await page.getByRole("button", { name: /Ampliar/ }).filter({ visible: true }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("borrador invisible y próximo ingreso no comprable", async ({ page, shop }) => {
  await db.from("products").update({ is_upcoming: true }).eq("id", shop.productId);
  await page.goto(`/producto/${shop.slug}`);
  await expect(page.getByText("Próximo ingreso").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Agregar al carrito" })).toHaveCount(0);
  const { data } = await db.from("products").insert({ name: "Borrador", slug: `tmp-e2e-draft-${shop.run}`, price: 1000 }).select("id").single();
  expect((await page.goto(`/producto/tmp-e2e-draft-${shop.run}`))!.status()).toBe(404);
  await db.from("products").delete().eq("id", data!.id);
});

test("SEO: metadatos, datos estructurados, sitemap y robots", async ({ page, request, shop }) => {
  await page.goto(`/producto/${shop.slug}`);
  await expect(page).toHaveTitle(new RegExp(shop.name));
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", new RegExp(`/producto/${shop.slug}$`));
  const ld = (await page.locator("script[type='application/ld+json']").allTextContents()).flatMap((t) => JSON.parse(t));
  const product = ld.flatMap((x) => x["@graph"] ?? [x]).find((x) => x["@type"] === "Product");
  expect(JSON.stringify(product)).toContain('"priceCurrency":"ARS"');
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("/admin");
  const { data: demo } = await db.from("products").select("slug").eq("is_demo", true).limit(1);
  if (demo?.[0]) {
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain(demo[0].slug);
    await page.goto(`/producto/${demo[0].slug}`);
    await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
    await expect(page.getByText(/demostración/i).first()).toBeVisible();
  }
});

test("arrepentimiento entrega un código de trámite", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /arrepentimiento/i }).first().click();
  await page.waitForURL("**/arrepentimiento");
  const contact = `e2e-${Date.now()}@test.local`;
  await page.getByLabel(/Nombre/).fill("Ana Prueba");
  await page.getByLabel(/Teléfono|Contacto|email/i).first().fill(contact);
  await page.locator("main").getByRole("button", { name: /Enviar|Solicitar/ }).click();
  await expect(page.getByText(/código de trámite es A[2-9A-Z]{7}/)).toBeVisible();
  await db.from("withdrawal_requests").delete().eq("contact", contact);
});
