/** Pesos argentinos enteros: 25000 → "$25.000". */
export function formatARS(value: number): string {
  const s = Math.abs(Math.round(value)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${value < 0 ? "-" : ""}$${s}`;
}

const TZ = "America/Argentina/Buenos_Aires";
export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));

export function slugify(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
}

export const discountPercent = (list: number, price: number) => Math.round((1 - price / list) * 100);
/** Precio sin impuestos nacionales (IVA). */
export const netPrice = (gross: number, vatRate: number) => Math.round(gross / (1 + vatRate / 100));

/** Color de texto legible sobre un fondo dado (contraste WCAG). */
export function readableOn(hex: string): "#FFFFFF" | "#0B0B0C" {
  const n = parseInt(hex.slice(1), 16);
  const lum = [n >> 16, (n >> 8) & 255, n & 255]
    .map((c) => c / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((acc, c, i) => acc + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  return 1.05 / (lum + 0.05) >= (lum + 0.05) / 0.053 ? "#FFFFFF" : "#0B0B0C";
}
