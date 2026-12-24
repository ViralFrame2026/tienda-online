import { describe, expect, it } from "vitest";
import { csvCell, normalizePhone, orderSearchFilter, parseARS } from "@/lib/admin/ops-utils";

describe("utilidades del panel", () => {
  it("lleva teléfonos argentinos al formato de WhatsApp", () => {
    for (const t of ["+54 9 11 5591-2747", "011 15 5591-2747", "11 5591 2747", "5491155912747", "15-5591-2747"]) expect(normalizePhone(t), t).toBe("5491155912747");
    expect(normalizePhone("0351 15 555-1234")).toBe("5493515551234");
    expect(normalizePhone("no tengo")).toBeNull();
  });
  it("neutraliza fórmulas en CSV", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("Remera")).toBe('"Remera"');
    expect(csvCell(-3)).toBe("-3");
  });
  it("interpreta importes escritos a mano y rechaza los ambiguos", () => {
    expect(["25.000", "$ 25000", "25.000,00"].map(parseARS)).toEqual([25000, 25000, 25000]);
    for (const t of ["25.00", "-5", "1e5", "abc", ""]) expect(parseARS(t), t).toBeNaN();
  });
  it("la búsqueda no permite inyectar filtros", () => {
    const f = orderSearchFilter('x",status.eq.delivered')!;
    expect(f.match(/(?<!\\)"/g)).toHaveLength(6); // tres valores, cada uno entre comillas
    expect(orderSearchFilter("  ")).toBeNull();
  });
});
