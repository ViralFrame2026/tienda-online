import { pick, addToCart, db, expect, horizontalOverflow, login, stockOf, test } from "./fixtures";

test("sin sesión no se entra al panel", async ({ page, request }) => {
  for (const p of ["/admin", "/admin/pedidos", "/admin/configuracion", "/admin/productos/nuevo"]) {
    await page.goto(p);
    await expect(page, p).toHaveURL(/\/admin\/login$/);
  }
  for (const p of ["/admin/inventario/exportar", "/admin/suscriptores/exportar", "/admin/pedidos/exportar"]) expect(await (await request.get(p)).text(), p).not.toMatch(/SKU|Artículos|@.*\n/);
});

test("credenciales incorrectas y usuarios sin rol no ingresan", async ({ page }) => {
  const email = `e2e-norol-${Date.now()}@test.local`;
  const { data } = await db.auth.admin.createUser({ email, password: "Prueba-e2e-2026", email_confirm: true });
  for (const [pass, msg] of [["incorrecta-1", "Email o contraseña incorrectos."], ["Prueba-e2e-2026", "Esta cuenta no tiene acceso al panel."]] as const) {
    await page.goto("/admin/login");
    await page.getByLabel(/Email/).fill(email);
    await page.getByLabel(/Contraseña/).fill(pass);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByText(msg)).toBeVisible();
  }
  await db.auth.admin.deleteUser(data.user!.id);
});

test("ciclo de venta: del pedido web a la confirmación, el pago y la cancelación con restitución", async ({ page, context, shop, admin }) => {
  await context.route("https://wa.me/**", (r) => r.fulfill({ body: "ok" }));
  await addToCart(page, shop, "Negro", "L", 3);
  await page.goto("/carrito");
  await page.getByRole("button", { name: "Finalizar compra por WhatsApp" }).click();
  await page.waitForURL(/\/pedido\//);
  const orderUrl = page.url();
  const { data } = await db.from("order_items").select("order:orders(id,code)").eq("product_id", shop.productId).single();
  const { id, code } = data!.order!;

  await login(page, admin);
  await page.goto("/admin/pedidos");
  await page.getByRole("link", { name: new RegExp(code) }).filter({ visible: true }).first().click();
  await page.waitForURL(`**/admin/pedidos/${id}`);
  await page.getByRole("button", { name: "Confirmar venta" }).first().click();
  await page.getByRole("button", { name: "Confirmar y descontar stock" }).click();
  await expect(page.getByText("Venta confirmada.", { exact: false }).first()).toBeVisible();
  expect(await stockOf(shop.variants["Negro-L"]!)).toBe(1);

  // La tienda pública refleja el stock nuevo de inmediato.
  await page.goto(`/producto/${shop.slug}`);
  await pick(page, "Negro");
  await pick(page, "L");
  await expect(page.getByText("Queda 1", { exact: true })).toBeVisible();
  await page.goto(orderUrl);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Confirmado");

  await page.goto(`/admin/pedidos/${id}`);
  await page.getByRole("button", { name: "Registrar pago" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Registrar pago" }).click();
  await expect.poll(async () => (await db.from("orders").select("payment_status,paid_amount").eq("id", id).single()).data).toEqual({ payment_status: "paid", paid_amount: 60000 });

  const csv = await (await page.request.get(`/admin/pedidos/exportar?q=${code}`)).text();
  expect(csv.trim().split("\r\n")).toHaveLength(2);
  expect(csv).toContain(`3 x ${shop.name} Negro L`);
  expect(csv).toContain('"Transferencia";60000');

  await page.getByRole("button", { name: "Cancelar pedido" }).click();
  await page.getByLabel(/Motivo/).fill("Prueba de cancelación");
  await page.getByRole("button", { name: "Cancelar el pedido" }).click();
  await expect.poll(() => stockOf(shop.variants["Negro-L"]!)).toBe(4);
  await expect(page.getByRole("button", { name: "Cancelar pedido" })).toHaveCount(0);
  expect((await db.from("inventory_movements").select("type,quantity").eq("order_id", id).order("id")).data).toEqual([{ type: "sale", quantity: -3 }, { type: "cancellation", quantity: 3 }]);
});

test("cambiar un precio en el panel actualiza la tienda", async ({ page, context, shop, admin }) => {
  await page.goto(`/producto/${shop.slug}`);
  await expect(page.getByText("$20.000").filter({ visible: true }).first()).toBeVisible();
  await login(page, admin);
  await page.goto(`/admin/productos/${shop.productId}`);
  const price = page.getByLabel(/^Precio promocional/);
  const save = page.getByRole("button", { name: /^Guardar/ }).first();
  // Lo escrito antes de que el formulario termine de cargar no cuenta como cambio.
  await expect(async () => { await price.fill(""); await price.fill("18.500"); await expect(save).toBeEnabled({ timeout: 1000 }); }).toPass();
  await save.click();
  await expect.poll(async () => (await db.from("products").select("sale_price").eq("id", shop.productId).single()).data!.sale_price).toBe(18500);
  await expect(page.getByText("Cambios guardados").filter({ visible: true }).first()).toBeVisible();
  // En otra pestaña, como un cliente: comparte la caché del navegador y no interrumpe al panel, que se está actualizando.
  const visitor = await context.newPage();
  await visitor.goto(`/producto/${shop.slug}`);
  await expect(visitor.getByText("$18.500").filter({ visible: true }).first()).toBeVisible();
});

test("el empleado no accede a secciones de administrador", async ({ page, employee }) => {
  await login(page, employee);
  for (const p of ["configuracion", "usuarios", "cupones", "categorias", "suscriptores", "paginas", "medidas", "destacados"]) {
    await page.goto(`/admin/${p}`);
    await expect(page, p).toHaveURL(/denegado=1/);
  }
  await page.goto("/admin/pedidos");
  await expect(page.getByRole("heading", { level: 1, name: "Pedidos" })).toBeVisible();
});

test("todas las secciones del panel cargan sin desbordar", async ({ page, admin }) => {
  await login(page, admin);
  for (const p of ["", "/pedidos", "/inventario", "/arrepentimientos", "/cupones", "/productos", "/productos/nuevo", "/destacados", "/categorias", "/colecciones", "/disenos", "/etiquetas", "/talles-y-colores", "/medidas", "/paginas", "/paginas/envios", "/suscriptores", "/usuarios", "/usuarios/mi-cuenta", "/configuracion"]) {
    const res = await page.goto(`/admin${p}`);
    expect(res!.status(), p).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }), p).toHaveCount(1);
    expect(await horizontalOverflow(page), p).toBeLessThanOrEqual(0);
  }
});

test("si la sesión vence mientras se edita, lo explica y permite retomar", async ({ page, context, shop, admin }) => {
  await login(page, admin);
  const session = await context.cookies();
  expect(session.filter((c) => c.name.startsWith("sb-")).every((c) => c.httpOnly)).toBe(true);
  await page.goto(`/admin/productos/${shop.productId}`);
  await page.getByLabel(/^Precio promocional/).fill("17.000");
  await context.clearCookies();
  await page.getByRole("button", { name: /^Guardar/ }).first().click();
  await expect(page.getByText("Tu sesión venció.", { exact: false }).filter({ visible: true }).first()).toBeVisible();
  await context.addCookies(session); // ingresó en otra pestaña
  await page.getByRole("button", { name: /^Guardar/ }).first().click();
  await expect.poll(async () => (await db.from("products").select("sale_price").eq("id", shop.productId).single()).data!.sale_price).toBe(17000);
});

test("frena la prueba de contraseñas por visitante", async ({ page }) => {
  for (let i = 0; i < 11; i++) {
    await page.goto("/admin/login");
    await page.getByLabel(/Email/).fill("nadie@test.local");
    await page.getByLabel(/Contraseña/).fill(`incorrecta-${i}`);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByText(i < 10 ? "Email o contraseña incorrectos." : "Demasiados intentos.", { exact: false }).first()).toBeVisible();
  }
});

test("sube la foto de un producto, reducida y en un formato liviano", async ({ page, shop, admin }) => {
  await login(page, admin);
  await page.goto(`/admin/productos/${shop.productId}`);
  // Foto grande con ruido: como PNG superaría el máximo, igual que una foto real.
  const photo = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 2400; c.height = 3000;
    const g = c.getContext("2d")!, d = g.createImageData(c.width, c.height);
    for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : 90 + Math.random() * 60;
    g.putImageData(d, 0, 0);
    return c.toDataURL("image/jpeg", 0.6).split(",")[1]!;
  });
  await page.locator("input[type=file]").first().setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: Buffer.from(photo, "base64") });
  const uploaded = async () => (await db.from("product_images").select("storage_path").eq("product_id", shop.productId).not("storage_path", "is", null)).data!;
  await expect.poll(async () => (await uploaded()).length, { timeout: 20_000 }).toBe(1);
  const path = (await uploaded())[0]!.storage_path!;
  expect(path).toMatch(/\.(webp|jpg)$/);
  // La foto se ve en el panel, ya pasada por el optimizador de imágenes.
  const img = page.locator(`img[src*="${path.split("/").pop()}"]`).first();
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
  await page.goto("about:blank");
  await db.storage.from("media").remove([path]);
});
