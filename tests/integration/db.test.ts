// Pruebas contra Supabase real (local). Requiere `npm run db:start`. Crea y borra sus propios datos.
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/lib/database.types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(url ?? "")) throw new Error("Estas pruebas solo corren contra Supabase local.");
type Db = SupabaseClient<Database>;
const make = (key: string): Db => createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const service = make(process.env.SUPABASE_SERVICE_ROLE_KEY!);
const anon = make(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
const run = randomUUID().slice(0, 8);
const users: string[] = [];
const orders: string[] = [];
let admin: Db, employee: Db, outsider: Db, adminId: string;
let productId: string, draftId: string, vA: string, vB: string, vOff: string, vDraft: string;

async function login(role: "admin" | "employee" | null): Promise<[Db, string]> {
  const email = `t-${role}-${run}@test.local`, password = "Prueba-segura-1";
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { role: "admin" } });
  if (error) throw error;
  users.push(data.user.id);
  if (role) await service.from("profiles").update({ role }).eq("id", data.user.id);
  const c = make(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const s = await c.auth.signInWithPassword({ email, password });
  if (s.error) throw s.error;
  return [c, data.user.id];
}
type Res = { ok: boolean; error?: string; code: string; token: string; duplicate?: boolean; cart: { issues: { code: string; available: number }[] } };
async function order(items: { variant_id: string; quantity: number }[], opts: { key?: string; coupon?: string; client?: string; customer?: object; expected?: number } = {}) {
  const { data, error } = await service.rpc("create_order", { p_items: items, p_customer: (opts.customer ?? { name: "Ana" }) as never, p_coupon: opts.coupon ?? "", p_idempotency_key: opts.key ?? randomUUID(), p_client: opts.client ?? randomUUID(), p_expected_total: opts.expected });
  if (error) throw new Error(error.message);
  const r = data as unknown as Res;
  if (!r.ok) return { ...r, id: "" };
  const { data: o } = await service.from("orders").select("id").eq("code", r.code).single();
  if (!orders.includes(o!.id)) orders.push(o!.id);
  return { ...r, id: o!.id };
}
const stock = async (id: string) => (await service.from("product_variants").select("stock").eq("id", id).single()).data!.stock;
const setStock = (id: string, q: number) => admin.rpc("adjust_stock", { p_variant_id: id, p_mode: "set", p_quantity: q, p_reason: "Prueba" });
const status = async (id: string) => (await service.from("orders").select("*").eq("id", id).single()).data!;

beforeAll(async () => {
  [admin, adminId] = await login("admin");
  [employee] = await login("employee");
  [outsider] = await login(null);
  const colors = (await service.from("colors").select("id,name").order("sort_order").limit(2)).data!;
  const sizes = (await service.from("sizes").select("id,name").order("sort_order").limit(2)).data!;
  const product = async (name: string, st: string) => {
    const { data, error } = await admin.from("products").insert({ name, slug: `tmp-int-${st}-${run}`, price: 10000, sale_price: 8000, status: st }).select("id").single();
    if (error) throw error;
    return data.id;
  };
  productId = await product("Remera integración", "published");
  draftId = await product("Borrador integración", "draft");
  const variant = async (p: string, c: number, s: number, active = true) => {
    const { data, error } = await admin.from("product_variants").insert({ product_id: p, color_id: colors[c]!.id, size_id: sizes[s]!.id, sku: `TMP-${run.toUpperCase()}-${p === draftId ? "D" : "P"}${c}${s}`, is_active: active }).select("id").single();
    if (error) throw error;
    return data.id;
  };
  vA = await variant(productId, 0, 0); vB = await variant(productId, 0, 1); vOff = await variant(productId, 1, 0, false); vDraft = await variant(draftId, 0, 0);
  await setStock(vA, 5); await setStock(vB, 3); await setStock(vOff, 9); await setStock(vDraft, 9);
});
afterAll(async () => {
  if (orders.length) await service.from("orders").delete().in("id", orders);
  await service.from("inventory_movements").delete().like("sku", `TMP-${run.toUpperCase()}%`);
  await service.from("products").delete().in("id", [productId, draftId].filter(Boolean));
  await service.from("coupons").delete().like("code", `T${run.toUpperCase()}%`);
  for (const u of users) await service.auth.admin.deleteUser(u);
});

describe("pedido", () => {
  it("calcula precio y total en la base, ignorando lo que mande el navegador", async () => {
    const r = await order([{ variant_id: vA, quantity: 2, unit_price: 1, line_total: 1 } as never]);
    const o = await status(r.id);
    expect(o).toMatchObject({ status: "pending", subtotal: 16000, total: 16000, stock_deducted: false, payment_status: "unpaid" });
    const { data } = await service.from("order_items").select("*").eq("order_id", r.id);
    expect(data).toMatchObject([{ product_name: "Remera integración", unit_price: 8000, quantity: 2, line_total: 16000 }]);
    expect(await stock(vA)).toBe(5); // crear el pedido no descuenta
  });
  it("es idempotente ante doble clic simultáneo", async () => {
    const key = randomUUID();
    const rs = await Promise.all([1, 2, 3, 4].map(() => order([{ variant_id: vA, quantity: 1 }], { key })));
    expect(new Set(rs.map((r) => r.code)).size).toBe(1);
    expect(rs.filter((r) => !r.duplicate)).toHaveLength(1);
  });
  it("suma líneas repetidas antes de controlar stock", async () => {
    const r = await order([{ variant_id: vB, quantity: 2 }, { variant_id: vB, quantity: 2 }]);
    expect(r).toMatchObject({ ok: false, error: "CART_CHANGED", cart: { issues: [{ code: "INSUFFICIENT_STOCK", available: 3 }] } });
  });
  it("rechaza variantes inactivas, borradores, inexistentes y próximos ingresos", async () => {
    for (const v of [vOff, vDraft, randomUUID()]) expect((await order([{ variant_id: v, quantity: 1 }])).cart.issues[0]!.code).toBe("UNAVAILABLE");
    await admin.from("products").update({ is_upcoming: true }).eq("id", productId);
    expect((await order([{ variant_id: vA, quantity: 1 }])).cart.issues[0]!.code).toBe("UPCOMING");
    await admin.from("products").update({ is_upcoming: false }).eq("id", productId);
  });
  it("rechaza carrito vacío y cantidades cero, negativas o absurdas", async () => {
    expect((await order([])).error).toBe("EMPTY_CART");
    for (const q of [0, -3, 1000]) await expect(order([{ variant_id: vA, quantity: q }])).rejects.toThrow("INVALID_QUANTITY");
  });
  it("respeta la ventana de vigencia de la promoción", async () => {
    await admin.from("products").update({ sale_ends_at: "2020-01-01T00:00:00Z" }).eq("id", productId);
    expect((await status((await order([{ variant_id: vA, quantity: 1 }])).id)).total).toBe(10000);
    await admin.from("products").update({ sale_ends_at: null }).eq("id", productId);
  });
  it("conserva el precio histórico si el producto cambia", async () => {
    const r = await order([{ variant_id: vA, quantity: 1 }]);
    await admin.from("products").update({ sale_price: 7000 }).eq("id", productId);
    expect((await status(r.id)).total).toBe(8000);
    await admin.from("products").update({ sale_price: 8000 }).eq("id", productId);
  });
  it("no crea el pedido si el total cambió respecto del que vio el cliente", async () => {
    const r = await order([{ variant_id: vA, quantity: 1 }], { expected: 5000 });
    expect(r).toMatchObject({ ok: false, error: "PRICE_CHANGED", cart: { total: 8000 } });
    expect((await order([{ variant_id: vA, quantity: 1 }], { expected: 8000 })).ok).toBe(true);
  });
  it("no mezcla demostración con mercadería real", async () => {
    await service.from("products").update({ is_demo: true, status: "published" }).eq("id", draftId);
    const mixed = await order([{ variant_id: vA, quantity: 1 }, { variant_id: vDraft, quantity: 1 }]);
    expect(mixed).toMatchObject({ error: "CART_CHANGED", cart: { issues: [{ code: "DEMO", variant_id: vDraft }] } });
    expect((await order([{ variant_id: vDraft, quantity: 1 }])).ok).toBe(true);
    await service.from("products").update({ is_demo: false, status: "draft" }).eq("id", draftId);
  });
  it("limita la cantidad de pedidos por visitante", async () => {
    const client = randomUUID();
    const rs = [];
    for (let i = 0; i < 16; i++) rs.push(await order([{ variant_id: vA, quantity: 1 }], { client }));
    expect(rs.slice(0, 15).every((r) => r.ok)).toBe(true);
    expect(rs[15]!.error).toBe("RATE_LIMITED");
  });
});

describe("cupones", () => {
  it("no deja superar el máximo de usos al confirmar pedidos que ya lo traían", async () => {
    const code = `T${run.toUpperCase()}MAX`;
    await admin.from("coupons").insert({ code, type: "fixed", value: 1000, max_uses: 1 });
    const [a, b] = [await order([{ variant_id: vA, quantity: 1 }], { coupon: code }), await order([{ variant_id: vA, quantity: 1 }], { coupon: code })];
    const before = await stock(vA);
    expect((await admin.rpc("confirm_order", { p_order_id: a.id })).error).toBeNull();
    expect((await admin.rpc("confirm_order", { p_order_id: b.id })).error?.message).toBe("COUPON_EXHAUSTED");
    expect(await stock(vA)).toBe(before - 1); // el rechazo no descuenta nada
    expect((await status(b.id)).status).toBe("pending");
    await admin.rpc("cancel_order", { p_order_id: a.id, p_reason: "Prueba" });
  });
  it("limita los intentos de adivinar cupones también al crear pedidos", async () => {
    const client = randomUUID();
    const tries = await Promise.all(Array.from({ length: 45 }, (_, i) => order([{ variant_id: vA, quantity: 999 }], { coupon: `NO${i}`, client })));
    expect(tries.filter((t) => t.error === "RATE_LIMITED")).toHaveLength(5);
  });
  it("aplica, exige mínimo y cuenta el uso solo al confirmar", async () => {
    const code = `T${run.toUpperCase()}`;
    const { error } = await admin.from("coupons").insert({ code, type: "percent", value: 10, min_subtotal: 10000, max_uses: 1 });
    expect(error).toBeNull();
    expect((await order([{ variant_id: vA, quantity: 1 }], { coupon: code })).error).toBe("COUPON_INVALID");
    const r = await order([{ variant_id: vA, quantity: 2 }], { coupon: code.toLowerCase() });
    expect(await status(r.id)).toMatchObject({ subtotal: 16000, discount: 1600, total: 14400, coupon_code: code });
    const used = async () => (await service.from("coupons").select("used_count").eq("code", code).single()).data!.used_count;
    expect(await used()).toBe(0);
    await admin.rpc("confirm_order", { p_order_id: r.id });
    expect(await used()).toBe(1);
    expect((await order([{ variant_id: vA, quantity: 2 }], { coupon: code })).error).toBe("COUPON_INVALID");
    await admin.rpc("cancel_order", { p_order_id: r.id, p_reason: "Prueba" });
    expect(await used()).toBe(0);
  });
});

describe("venta e inventario", () => {
  it("confirma una sola vez aunque se dispare en paralelo", async () => {
    await setStock(vA, 5);
    const r = await order([{ variant_id: vA, quantity: 2 }]);
    const rs = await Promise.all([1, 2, 3].map(() => admin.rpc("confirm_order", { p_order_id: r.id })));
    expect(rs.filter((x) => !x.error)).toHaveLength(1);
    expect(rs.filter((x) => x.error).every((x) => x.error!.message === "ORDER_NOT_PENDING")).toBe(true);
    expect(await stock(vA)).toBe(3);
    const { data } = await service.from("inventory_movements").select("*").eq("order_id", r.id);
    expect(data).toMatchObject([{ type: "sale", quantity: -2, stock_after: 3, created_by: adminId }]);
    expect(await status(r.id)).toMatchObject({ status: "confirmed", confirmed_by: adminId, stock_deducted: true });
  });
  it("no sobrevende: dos pedidos compiten por las últimas unidades", async () => {
    await setStock(vA, 3); await setStock(vB, 3);
    // Líneas en orden inverso para provocar un deadlock si los bloqueos no estuvieran ordenados.
    const a = await order([{ variant_id: vA, quantity: 2 }, { variant_id: vB, quantity: 2 }]);
    const b = await order([{ variant_id: vB, quantity: 2 }, { variant_id: vA, quantity: 2 }]);
    const rs = await Promise.all([a, b].map((o) => admin.rpc("confirm_order", { p_order_id: o.id })));
    expect(rs.filter((x) => !x.error)).toHaveLength(1);
    expect(rs.find((x) => x.error)!.error!.message).toBe("INSUFFICIENT_STOCK");
    expect([await stock(vA), await stock(vB)]).toEqual([1, 1]);
  });
  it("si falta una línea no descuenta ninguna (todo o nada)", async () => {
    await setStock(vA, 5); await setStock(vB, 2);
    const r = await order([{ variant_id: vA, quantity: 1 }, { variant_id: vB, quantity: 2 }]);
    await setStock(vB, 1);
    expect((await admin.rpc("confirm_order", { p_order_id: r.id })).error!.message).toBe("INSUFFICIENT_STOCK");
    expect([await stock(vA), await stock(vB)]).toEqual([5, 1]);
    expect((await status(r.id)).status).toBe("pending");
  });
  it("cancela con motivo y restituye una sola vez", async () => {
    await setStock(vA, 5);
    const r = await order([{ variant_id: vA, quantity: 2 }]);
    await admin.rpc("confirm_order", { p_order_id: r.id });
    expect((await admin.rpc("cancel_order", { p_order_id: r.id, p_reason: " " })).error!.message).toBe("REASON_REQUIRED");
    const rs = await Promise.all([1, 2].map(() => admin.rpc("cancel_order", { p_order_id: r.id, p_reason: "Cliente desistió" })));
    expect(rs.filter((x) => !x.error)).toHaveLength(1);
    expect(await stock(vA)).toBe(5);
    expect(await status(r.id)).toMatchObject({ status: "cancelled", cancel_reason: "Cliente desistió", stock_deducted: false });
  });
  it("cancela sin restituir cuando se pide, y un pendiente cancelado no suma stock", async () => {
    await setStock(vA, 5);
    const r = await order([{ variant_id: vA, quantity: 1 }]);
    await admin.rpc("confirm_order", { p_order_id: r.id });
    await admin.rpc("cancel_order", { p_order_id: r.id, p_reason: "Prenda dañada", p_restore_stock: false });
    expect(await stock(vA)).toBe(4);
    const p = await order([{ variant_id: vA, quantity: 1 }]);
    await admin.rpc("cancel_order", { p_order_id: p.id, p_reason: "No respondió" });
    expect(await stock(vA)).toBe(4);
  });
  it("controla transiciones y pagos", async () => {
    await setStock(vA, 5);
    const r = await order([{ variant_id: vA, quantity: 1 }]);
    const pay = () => admin.rpc("register_payment", { p_order_id: r.id, p_paid: true, p_method: "Transferencia", p_amount: 8000 });
    expect((await admin.rpc("advance_order", { p_order_id: r.id, p_status: "shipped" })).error!.message).toBe("INVALID_TRANSITION");
    expect((await pay()).error!.message).toBe("ORDER_NOT_CONFIRMED");
    await admin.rpc("confirm_order", { p_order_id: r.id });
    expect((await pay()).error).toBeNull();
    expect((await employee.rpc("advance_order", { p_order_id: r.id, p_status: "shipped" })).error).toBeNull();
    expect((await employee.rpc("advance_order", { p_order_id: r.id, p_status: "confirmed" })).error!.message).toBe("INVALID_TRANSITION");
    expect(await status(r.id)).toMatchObject({ status: "shipped", payment_status: "paid", paid_amount: 8000 });
    expect((await service.from("order_status_history").select("id").eq("order_id", r.id)).data).toHaveLength(4);
  });
  it("impide stock negativo, ajustes sin motivo y borrar variantes comprometidas", async () => {
    await setStock(vA, 5);
    expect((await admin.rpc("adjust_stock", { p_variant_id: vA, p_mode: "add", p_quantity: -6, p_reason: "Prueba" })).error!.message).toBe("NEGATIVE_STOCK");
    expect((await admin.rpc("adjust_stock", { p_variant_id: vA, p_mode: "add", p_quantity: 1, p_reason: "" })).error!.message).toBe("REASON_REQUIRED");
    await order([{ variant_id: vA, quantity: 1 }]);
    expect((await admin.from("product_variants").delete().eq("id", vA)).error!.message).toBe("VARIANT_IN_USE");
  });
});

describe("seguridad (RLS y permisos)", () => {
  const denied = (r: { error: { code: string } | null }) => expect(r.error?.code).toBe("42501");
  it("el ajuste en lote es todo o nada y no está abierto a visitantes", async () => {
    const [a, b] = [await stock(vA), await stock(vB)];
    const entries = (qa: number, qb: number) => [{ variant_id: vA, quantity: qa }, { variant_id: vB, quantity: qb }];
    const bad = await admin.rpc("adjust_stock_many", { p_entries: entries(5, -9999), p_mode: "add", p_reason: "Prueba" });
    expect(bad.error?.message).toBe("NEGATIVE_STOCK");
    expect([await stock(vA), await stock(vB)]).toEqual([a, b]);
    expect((await admin.rpc("adjust_stock_many", { p_entries: entries(2, 3), p_mode: "add", p_reason: "Prueba" })).error).toBeNull();
    expect([await stock(vA), await stock(vB)]).toEqual([a + 2, b + 3]);
    for (const c of [anon, outsider]) expect((await c.rpc("adjust_stock_many", { p_entries: entries(1, 1), p_mode: "add", p_reason: "Prueba" })).error).not.toBeNull();
  });
  it("el visitante solo ve lo publicado", async () => {
    expect((await anon.from("products").select("id").eq("id", draftId)).data).toEqual([]);
    expect((await anon.from("product_variants").select("id").in("id", [vOff, vDraft])).data).toEqual([]);
    expect((await anon.from("catalog_products").select("id,price").eq("id", productId)).data).toEqual([{ id: productId, price: 8000 }]);
  });
  it("el visitante no lee datos internos ni personales", async () => {
    for (const t of ["orders", "order_items", "customer_addresses", "order_status_history", "inventory_movements", "profiles", "roles", "coupons", "newsletter_subscribers", "withdrawal_requests"] as const) denied(await anon.from(t).select("*").limit(1));
  });
  it("el visitante no ejecuta operaciones, ni siquiera crear pedidos por fuera del servidor", async () => {
    denied(await anon.rpc("create_order", { p_items: [], p_customer: {}, p_coupon: "", p_idempotency_key: randomUUID(), p_client: "x" }));
    denied(await anon.rpc("get_order_by_token", { p_token: randomUUID() }));
    denied(await anon.rpc("quote_cart", { p_items: [] }));
    denied(await anon.rpc("confirm_order", { p_order_id: randomUUID() }));
    denied(await anon.rpc("adjust_stock", { p_variant_id: vA, p_mode: "set", p_quantity: 999, p_reason: "hack" }));
    denied(await anon.rpc("admin_dashboard"));
    denied(await anon.from("products").update({ price: 1 }).eq("id", productId));
    denied(await anon.from("store_settings").update({ whatsapp_number: "5490000000000" }).eq("id", 1));
  });
  it("un usuario sin rol no obtiene nada, aunque sus metadatos digan admin", async () => {
    expect((await outsider.from("orders").select("id")).data).toEqual([]);
    denied(await outsider.rpc("confirm_order", { p_order_id: randomUUID() }));
    denied(await outsider.rpc("admin_dashboard"));
    await outsider.from("products").update({ price: 1 }).eq("id", productId);
    expect((await service.from("products").select("price").eq("id", productId).single()).data!.price).toBe(10000);
    denied(await outsider.from("profiles").update({ role: "admin" }).eq("id", (await outsider.auth.getUser()).data.user!.id));
  });
  it("el empleado opera pedidos y stock pero no catálogo, cupones ni usuarios", async () => {
    expect((await employee.rpc("adjust_stock", { p_variant_id: vB, p_mode: "set", p_quantity: 7, p_reason: "Conteo" })).data).toBe(7);
    await employee.from("products").update({ price: 1 }).eq("id", productId);
    expect((await service.from("products").select("price").eq("id", productId).single()).data!.price).toBe(10000);
    denied(await employee.from("products").insert({ name: "x", slug: `tmp-x-${run}`, price: 1 }));
    expect((await employee.from("coupons").select("id")).data).toEqual([]);
    denied(await employee.rpc("set_staff_member", { p_user_id: users[1]!, p_role: "admin", p_full_name: "x", p_is_active: true }));
    denied(await employee.rpc("delete_demo_data"));
  });
  it("ni el administrador escribe stock, contadores o pedidos por fuera de las funciones", async () => {
    denied(await admin.from("product_variants").update({ stock: 999 }).eq("id", vA));
    denied(await admin.from("product_variants").insert({ product_id: productId, color_id: randomUUID(), size_id: randomUUID(), sku: "TMPX", stock: 5 }));
    denied(await admin.from("products").update({ sold_count: 999 }).eq("id", productId));
    denied(await admin.from("orders").update({ status: "delivered" }).neq("id", randomUUID()));
    denied(await admin.from("inventory_movements").delete().neq("id", 0));
  });
  it("Storage: solo administradores, solo imágenes", async () => {
    const png = new Uint8Array(32), path = `products/tmp-${run}.png`;
    for (const c of [anon, employee, outsider]) expect((await c.storage.from("media").upload(path, png, { contentType: "image/png" })).error).not.toBeNull();
    expect((await admin.storage.from("media").upload(path.replace("png", "svg"), "<svg/>", { contentType: "image/svg+xml" })).error).not.toBeNull();
    expect((await admin.storage.from("media").upload(path, png, { contentType: "image/png" })).error).toBeNull();
    await anon.storage.from("media").remove([path]);
    expect((await admin.storage.from("media").list("products", { search: `tmp-${run}` })).data).toHaveLength(1);
    await admin.storage.from("media").remove([path]);
  });
  it("el registro público está cerrado", async () => {
    expect((await anon.auth.signUp({ email: `x-${run}@test.local`, password: "Prueba-segura-1" })).error).not.toBeNull();
  });
});
