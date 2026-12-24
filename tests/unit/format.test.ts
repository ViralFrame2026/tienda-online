import { describe, expect, it } from "vitest";
import { sniffImage } from "@/lib/admin/media";
import { discountPercent, formatARS, formatDateTime, netPrice, readableOn, slugify } from "@/lib/format";

describe("formato", () => {
  it("pesos argentinos", () => {
    expect([0, 999, 25000, 1234567, -5000].map(formatARS)).toEqual(["$0", "$999", "$25.000", "$1.234.567", "-$5.000"]);
  });
  it("slugs, descuentos e IVA", () => {
    expect(slugify("  Remera Ñandú: Edición 2 ")).toBe("remera-nandu-edicion-2");
    expect(discountPercent(32000, 26900)).toBe(16);
    expect(netPrice(12100, 21)).toBe(10000);
  });
  it("hora de Argentina", () => expect(formatDateTime("2026-01-01T02:30:00Z")).toMatch(/31\/12\/2025.*23:30/));
  it("texto legible sobre el color de marca", () => {
    expect(readableOn("#0B0B0C")).toBe("#FFFFFF");
    expect(readableOn("#FFE600")).toBe("#0B0B0C");
  });
});

describe("validación de imágenes por contenido", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...Array(16).fill(0)]);
  it("reconoce formatos admitidos", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff))?.ext).toBe("jpg");
    expect(sniffImage(new TextEncoder().encode("RIFF0000WEBPVP8 0000"))?.ext).toBe("webp");
    expect(sniffImage(new TextEncoder().encode("0000ftypavif0000"))?.ext).toBe("avif");
  });
  it("rechaza SVG, HTML y archivos truncados", () => {
    expect(sniffImage(new TextEncoder().encode("<svg xmlns='x'><script>alert(1)</script></svg>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<!doctype html><html></html>"))).toBeNull();
    expect(sniffImage(new Uint8Array([0xff, 0xd8]))).toBeNull();
  });
});
