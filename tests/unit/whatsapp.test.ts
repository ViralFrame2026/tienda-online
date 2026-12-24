import { describe, expect, it } from "vitest";
import { buildOrderMessage, MAX_ENCODED_LENGTH, productInquiry, whatsappUrl, type MessageOrder } from "@/lib/whatsapp";

const copy = { greeting: "Hola! Quiero realizar el siguiente pedido:", closing: "Quedo a la espera de la confirmación. ¡Gracias!" };
const item = { product_name: "Remera Urban", design_name: "Urban", color_name: "Negro", size_name: "L", unit_price: 25000, quantity: 2, line_total: 50000 };
const order: MessageOrder = { code: "PABC1234", items: [item], subtotal: 50000, discount: 0, coupon_code: null, total: 50000, customer_name: "", locality: "", postal_code: "", address: "", delivery_method: "", customer_notes: "" };

describe("mensaje de WhatsApp", () => {
  it("respeta el formato comercial", () => {
    expect(buildOrderMessage(order, copy)).toBe(`Hola! Quiero realizar el siguiente pedido:

PEDIDO: #PABC1234

PRODUCTOS:

* Producto: Remera Urban
* Diseño: Urban
* Color: Negro
* Talle: L
* Cantidad: 2
* Precio unitario: $25.000
* Subtotal: $50.000

TOTAL: $50.000

Nombre:
[Completar]

Localidad:
[Completar]

Código postal:
[Completar]

Dirección:
[Completar]

Método de entrega:
[A coordinar]

Quedo a la espera de la confirmación. ¡Gracias!`);
  });
  it("incluye datos del cliente, cupón y observaciones en una sola línea cada uno", () => {
    const m = buildOrderMessage({ ...order, discount: 5000, coupon_code: "HOLA10", total: 45000, customer_name: "  Ñandú\nPérez ", customer_notes: "Timbre 2 & 3" }, copy);
    expect(m).toContain("SUBTOTAL: $50.000\nDESCUENTO (HOLA10): -$5.000\nTOTAL: $45.000");
    expect(m).toContain("Nombre:\nÑandú Pérez");
    expect(m).toContain("Observaciones:\nTimbre 2 & 3");
  });
  it("codifica caracteres especiales sin pérdida", () => {
    const text = "¡Año & talle #1? 100% ñandú\n+suma=ok 😀";
    const url = whatsappUrl("5491155912747", text);
    expect(url.startsWith("https://wa.me/5491155912747?text=")).toBe(true);
    expect(new URL(url).searchParams.get("text")).toBe(text);
    expect(url).not.toMatch(/[\s#ñ]/);
  });
  it("normaliza y valida el número", () => {
    expect(whatsappUrl("+54 9 11 5591-2747", "a")).toBe("https://wa.me/5491155912747?text=a");
    expect(() => whatsappUrl("123", "a")).toThrow();
  });
  it("compacta carritos grandes sin perder número de pedido ni total", () => {
    const items = Array.from({ length: 40 }, (_, n) => ({ ...item, product_name: `Remera edición especial número ${n}` }));
    const m = buildOrderMessage({ ...order, items, total: 2000000 }, copy);
    expect(encodeURIComponent(m).length).toBeLessThanOrEqual(MAX_ENCODED_LENGTH);
    expect(m).toContain("#PABC1234");
    expect(m).toContain("TOTAL: $2.000.000");
  });
  it("arma la consulta de producto", () => {
    expect(productInquiry({ name: "Gorra", url: "https://x.ar/p", color: "Gris", size: "Único" })).toBe("Hola! Quiero consultar por Gorra, color Gris, talle Único.\nhttps://x.ar/p");
  });
});
