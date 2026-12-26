export type FeedProduct = {
  id: string; url: string; name: string; description: string; category: string; is_upcoming: boolean; price: number; listPrice: number;
  images: { url: string; color_id: string | null }[];
  variants: { sku: string; stock: number; color: { id: string; name: string }; size: { name: string } }[];
};

// XML 1.0 no admite caracteres de control, ni siquiera escapados.
const esc = (t: string) => t.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
const tag = (name: string, value: string) => `<g:${name}>${esc(value)}</g:${name}>`;

/** Formato RSS de Google Merchant Center, que también lee el Administrador de ventas de Meta. Un artículo por variante. */
export function feedXml({ brand, url, products }: { brand: string; url: string; products: FeedProduct[] }): string {
  const items = products.filter((p) => p.images.length > 0 && !p.is_upcoming).flatMap((p) => p.variants.map((v) => {
    const own = p.images.filter((i) => i.color_id === v.color.id);
    const photos = [...own, ...p.images.filter((i) => i.color_id === null), ...p.images].filter((x, i, all) => all.indexOf(x) === i);
    return `<item>${[
      tag("id", v.sku), tag("item_group_id", p.id),
      tag("title", `${p.name} ${v.color.name} ${v.size.name}`.slice(0, 150)), tag("description", (p.description || p.name).slice(0, 5000)),
      tag("link", p.url), tag("image_link", photos[0]!.url), ...photos.slice(1, 11).map((i) => tag("additional_image_link", i.url)),
      tag("availability", v.stock > 0 ? "in_stock" : "out_of_stock"), tag("price", `${p.listPrice} ARS`), ...(p.price < p.listPrice ? [tag("sale_price", `${p.price} ARS`)] : []),
      tag("condition", "new"), tag("brand", brand), tag("identifier_exists", "no"), tag("color", v.color.name), tag("size", v.size.name), ...(p.category ? [tag("product_type", p.category)] : []),
    ].join("")}</item>`;
  }));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel><title>${esc(brand)}</title><link>${esc(url)}</link><description>${esc(`Catálogo de ${brand}`)}</description>${items.join("\n")}</channel></rss>\n`;
}
