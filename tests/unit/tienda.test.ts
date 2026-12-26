import { describe, expect, it } from "vitest";
import { feedXml, type FeedProduct } from "@/lib/feed";
import { visitorNetwork } from "@/lib/network";
import { searchTerms } from "@/lib/search";

const colors = [{ id: "n", name: "Negro" }, { id: "b", name: "Blanco" }, { id: "az", name: "Azul marino" }, { id: "g", name: "Gris" }, { id: "v", name: "Verde" }];
const sizes = [{ id: "s", name: "S" }, { id: "xl", name: "XL" }, { id: "u", name: "Único" }];

describe("búsqueda", () => {
  it("entiende colores en femenino y plural", () => {
    for (const w of ["negra", "NEGROS", "negras"]) expect(searchTerms(w, colors, sizes)[0]!.colorIds).toEqual(["n"]);
    expect(searchTerms("azul", colors, sizes)[0]!.colorIds).toEqual(["az"]);
    expect(searchTerms("grises", colors, sizes)[0]!.colorIds).toEqual(["g"]);
    expect(searchTerms("verdes", colors, sizes)[0]!.colorIds).toEqual(["v"]);
  });
  it("entiende talles y descarta palabras de relleno", () => {
    expect(searchTerms("remeras talle xl", colors, sizes)).toEqual([{ text: "remera", colorIds: [], sizeIds: [] }, { text: "xl", colorIds: [], sizeIds: ["xl"] }]);
    expect(searchTerms("unico", colors, sizes)[0]!.sizeIds).toEqual(["u"]);
    expect(searchTerms("de la", colors, sizes)).toHaveLength(2);
  });
  it("no deja pasar caracteres con significado en el filtro", () => {
    expect(searchTerms('a,b)%"_*{', colors, sizes).map((t) => t.text)).toEqual(["a", "b"]);
  });
});

describe("límite por conexión", () => {
  it("agrupa las direcciones IPv6 de una misma red", () => {
    const one = visitorNetwork("2800:810:abc:1::1");
    expect(visitorNetwork("2800:0810:0abc:0001:ffff:1:2:3")).toBe(one);
    expect(visitorNetwork("2800:810:abc:2::1")).not.toBe(one);
  });
  it("respeta IPv4 e identificadores desconocidos", () => {
    expect(visitorNetwork("::ffff:190.1.2.3")).toBe("190.1.2.3");
    expect(visitorNetwork("190.1.2.3")).toBe("190.1.2.3");
    expect(visitorNetwork("unknown")).toBe("unknown");
  });
});

describe("catálogo XML", () => {
  const p: FeedProduct = {
    id: "p1", url: "https://t.test/producto/a", name: 'Remera <A> & "B"', description: "", category: "Remeras", is_upcoming: false, price: 20000, listPrice: 25000,
    images: [{ url: "https://t.test/1.webp", color_id: "b" }, { url: "https://t.test/2.webp", color_id: "n" }],
    variants: [{ sku: "A-N-L", stock: 2, color: { id: "n", name: "Negro" }, size: { name: "L" } }, { sku: "A-B-L", stock: 0, color: { id: "b", name: "Blanco" }, size: { name: "L" } }],
  };
  it("publica un artículo por variante, con su foto, precio y stock", () => {
    const xml = feedXml({ brand: "Marca", url: "https://t.test/", products: [p] });
    const [first, second] = xml.match(/<item>.*<\/item>/g)!;
    expect(first).toContain("<g:image_link>https://t.test/2.webp</g:image_link>");
    expect(first).toContain("<g:price>25000 ARS</g:price><g:sale_price>20000 ARS</g:sale_price>");
    expect(first).toContain("in_stock");
    expect(second).toContain("out_of_stock");
    expect(xml).toContain("Remera &#60;A&#62; &#38; &#34;B&#34; Negro L");
  });
  it("omite próximos ingresos y productos sin foto", () => {
    expect(feedXml({ brand: "M", url: "u", products: [{ ...p, is_upcoming: true }, { ...p, images: [] }] })).not.toContain("<item>");
  });
});
