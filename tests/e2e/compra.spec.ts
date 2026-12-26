import { addToCart, db, expect, stockOf, test } from "./fixtures";

const finish = "Finalizar compra por WhatsApp";

test("compra completa: carrito, pedido pendiente y mensaje a WhatsApp", async ({ page, context, shop }) => {
  await context.route("https://wa.me/**", (r) => r.fulfill({ body: "whatsapp", contentType: "text/html" }));
  await addToCart(page, shop, "Negro", "L", 2);
  await page.getByRole("link", { name: "Revisar y finalizar" }).click();
  await expect(page.getByTestId("cart-total")).toHaveText("$40.000");
  await page.getByRole("textbox", { name: /^Nombre/ }).fill("José Ñúñez & Cía");
  await page.getByText("Dirección y observaciones").click();
  await page.getByRole("textbox", { name: /^Localidad/ }).fill("Lanús");
  const popup = context.waitForEvent("page");
  await page.getByRole("button", { name: finish }).dblclick(); // doble clic
  const wa = await popup;
  await wa.waitForURL(/wa\.me/);
  const link = new URL(wa.url());
  expect(link.origin + link.pathname).toBe("https://wa.me/5491155912747");
  const text = link.searchParams.get("text")!;
  await page.waitForURL(/\/pedido\//);

  const { data: rows } = await db.from("order_items").select("quantity,unit_price,order:orders(code,status,total,stock_deducted)").eq("product_id", shop.productId);
  expect(rows).toHaveLength(1); // un solo pedido pese al doble clic
  const o = rows![0]!.order!;
  expect(o).toMatchObject({ status: "pending", total: 40000, stock_deducted: false });
  for (const part of [`PEDIDO: #${o.code}`, `* Producto: ${shop.name}`, "* Color: Negro", "* Talle: L", "* Cantidad: 2", "* Precio unitario: $20.000", "* Subtotal: $40.000", "TOTAL: $40.000", "Nombre:\nJosé Ñúñez & Cía", "Localidad:\nLanús", "Dirección:\n[Completar]"]) expect(text).toContain(part);
  expect(await stockOf(shop.variants["Negro-L"]!)).toBe(4);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Último paso: envialo por WhatsApp");
  expect(await page.getByTestId("order-message").textContent()).toBe(text);
  await expect(page.getByTestId("open-whatsapp")).toHaveAttribute("href", wa.url());
  await expect(page.getByRole("button", { name: /Abrir carrito/ })).toHaveAccessibleName("Abrir carrito"); // vacío
});

test("copia el pedido si WhatsApp no abre", async ({ page, context, shop, browserName }) => {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => { window.open = () => null; }); // ventana bloqueada
  await addToCart(page, shop);
  await page.goto("/carrito");
  await page.getByRole("button", { name: finish }).click();
  await page.waitForURL(/\/pedido\//);
  await page.getByRole("button", { name: "Copiar pedido" }).click();
  await expect(page.getByRole("button", { name: "Pedido copiado" })).toBeVisible();
  // Solo Chromium deja leer el portapapeles en una prueba.
  if (browserName === "chromium") expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await page.getByTestId("order-message").textContent());
});

test("carrito: cantidades, cambio de variante, persistencia y eliminación", async ({ page, shop }) => {
  await addToCart(page, shop, "Negro", "M");
  await page.goto("/carrito");
  await page.getByRole("button", { name: "Sumar uno" }).click();
  await expect(page.getByTestId("cart-total")).toHaveText("$40.000");
  await page.reload();
  await expect(page.getByTestId("line-total")).toHaveText("$40.000");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Sumar uno" }).click();
  await expect(page.getByRole("button", { name: "Sumar uno" })).toBeDisabled(); // tope: 4 en stock
  await page.getByRole("button", { name: /Cambiar talle o color/ }).click();
  const dialog = page.getByRole("dialog", { name: "Cambiar talle o color" });
  await dialog.getByLabel("Color").selectOption("Blanco");
  await expect(dialog.getByRole("option", { name: "L (agotado)" })).toBeDisabled();
  await dialog.getByRole("button", { name: "Guardar cambio" }).click();
  await expect(page.getByText("Blanco, talle M")).toBeVisible();
  await page.getByRole("button", { name: /^Eliminar/ }).click();
  await expect(page.getByText("Todavía no agregaste productos.")).toBeVisible();
});

test("precio y stock se revalidan: un carrito manipulado no cambia lo que se cobra", async ({ page, shop }) => {
  await addToCart(page, shop, "Negro", "L", 3);
  await page.evaluate(() => {
    const k = "tienda-carrito-v1";
    localStorage.setItem(k, JSON.stringify(JSON.parse(localStorage.getItem(k)!).map((i: object) => ({ ...i, price: 1, stock: 999 }))));
  });
  await page.goto("/carrito");
  await expect(page.getByTestId("cart-total")).toHaveText("$60.000");
  // El stock baja mientras el cliente completa sus datos.
  await db.from("product_variants").update({ stock: 1 }).eq("id", shop.variants["Negro-L"]!);
  await page.getByRole("button", { name: finish }).click();
  await expect(page.getByText("Quedan 1 y pediste 3.")).toBeVisible();
  expect((await db.from("order_items").select("id").eq("product_id", shop.productId)).data).toHaveLength(0);
  await page.getByRole("button", { name: "Llevar 1" }).click();
  await expect(page.getByTestId("cart-total")).toHaveText("$20.000");
});

test("si el precio cambia con el carrito abierto, avisa antes de crear el pedido", async ({ page, context, shop }) => {
  await context.route("https://wa.me/**", (r) => r.fulfill({ body: "ok" }));
  await addToCart(page, shop);
  await page.goto("/carrito");
  await expect(page.getByTestId("cart-total")).toHaveText("$20.000");
  await expect(page.getByRole("button", { name: finish })).toBeEnabled();
  await db.from("products").update({ sale_price: 23000 }).eq("id", shop.productId);
  await page.getByRole("button", { name: finish }).click();
  await expect(page.getByText("el total era $20.000 y ahora es $23.000", { exact: false })).toBeVisible();
  await expect(page.getByTestId("cart-total")).toHaveText("$23.000");
  expect((await db.from("order_items").select("id").eq("product_id", shop.productId)).data).toHaveLength(0);
  await page.getByRole("button", { name: finish }).click();
  await page.waitForURL(/\/pedido\//);
  // El título no queda tapado por el encabezado fijo.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const [title, header] = await Promise.all([page.getByRole("heading", { level: 1 }).boundingBox(), page.getByRole("banner").boundingBox()]);
  expect(title!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
});

test("un producto de demostración no se puede pedir junto con uno real", async ({ page, shop }) => {
  await addToCart(page, shop);
  await page.goto("/producto/gorra-urban");
  await page.getByRole("button", { name: "Agregar al carrito" }).filter({ visible: true }).first().click();
  await page.goto("/carrito");
  await expect(page.getByText("no se puede pedir junto con productos reales", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: finish })).toBeDisabled();
  await page.getByRole("button", { name: "Quitar del carrito" }).click();
  await expect(page.getByRole("button", { name: finish })).toBeEnabled();
});
