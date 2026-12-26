"use client";
import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { ShareButton } from "@/components/store/share-button";
import { Gallery, type GalleryImage } from "@/components/store/gallery";
import { WhatsAppLink } from "@/components/store/whatsapp";
import { Button, buttonClass } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { discountPercent, formatARS } from "@/lib/format";
import { productInquiry, whatsappUrl } from "@/lib/whatsapp";

type Variant = { id: string; stock: number; color: { id: string; name: string; hex: string }; size: { id: string; name: string } };
export type ProductViewData = {
  id: string; slug: string; name: string; price: number; listPrice: number; onSale: boolean; net: number | null;
  isDemo: boolean; isUpcoming: boolean; inStock: boolean; lowStock: number; url: string; whatsapp: string; shipping: string;
  images: GalleryImage[]; variants: Variant[];
};
const unique = <T extends { id: string }>(list: T[]) => [...new Map(list.map((x) => [x.id, x])).values()];

export function ProductView({ product: p, title, sizeChart }: { product: ProductViewData; title: React.ReactNode; sizeChart?: React.ReactNode }) {
  const { items, add, setDrawerOpen } = useCart();
  const ids = useId();
  const sizeGroup = useRef<HTMLFieldSetElement>(null);
  const colors = unique(p.variants.map((v) => v.color));
  const sizes = unique(p.variants.map((v) => v.size));
  const stockOf = (color: string, size: string) => p.variants.find((v) => v.color.id === color && v.size.id === size)?.stock ?? 0;
  const colorStock = (color: string) => p.variants.some((v) => v.color.id === color && v.stock > 0);
  const buyable = p.inStock && !p.isUpcoming;

  const [colorId, setColorId] = useState(() => {
    const cover = p.images[0]?.color_id;
    return (cover && colorStock(cover) ? cover : colors.find((c) => colorStock(c.id))?.id) ?? colors[0]?.id ?? "";
  });
  const [sizeId, setSizeId] = useState(() => (sizes.length === 1 ? sizes[0]!.id : ""));
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  const [chartOpen, setChartOpen] = useState(false);
  const [target, setTarget] = useState<{ index: number } | null>(null);

  const color = colors.find((c) => c.id === colorId);
  const size = sizes.find((s) => s.id === sizeId);
  const variant = p.variants.find((v) => v.color.id === colorId && v.size.id === sizeId);
  const inCart = items.find((i) => i.variantId === variant?.id)?.quantity ?? 0;
  const left = Math.max(0, (variant?.stock ?? 0) - inCart);
  const quantity = Math.min(qty, Math.max(1, left));

  const pickColor = (id: string) => {
    setColorId(id);
    setMessage("");
    if (sizeId && stockOf(id, sizeId) < 1) {
      setSizeId("");
      if (buyable) setMessage(`El talle ${size!.name} no está disponible en ${colors.find((c) => c.id === id)!.name}. Elegí otro.`);
    }
    const i = p.images.findIndex((img) => img.color_id === id);
    if (i >= 0) setTarget({ index: i });
  };
  const addToCart = () => {
    if (!variant || variant.stock < 1) {
      setMessage(sizes.length > 1 ? "Elegí un talle para agregarlo al carrito." : "Elegí un color con stock.");
      const first = sizeGroup.current?.querySelector<HTMLInputElement>("input:not(:disabled)");
      first?.focus({ preventScroll: true });
      sizeGroup.current?.scrollIntoView({ block: "center" });
      return;
    }
    const image = p.images.find((i) => i.color_id === variant.color.id)?.url ?? p.images[0]?.url ?? null;
    const added = left > 0 && add({
      variantId: variant.id, productId: p.id, slug: p.slug, name: p.name, color: variant.color.name, size: variant.size.name,
      image, price: p.price, stock: variant.stock, isDemo: p.isDemo,
    }, quantity);
    if (!added) return setMessage("No podemos sumar más unidades de esta combinación.");
    setMessage("");
    setQty(1);
    setDrawerOpen(true);
  };

  const missingSize = !sizeId && sizes.length > 1;
  const soldOut = buyable ? sizes.filter((s) => stockOf(colorId, s.id) < 1) : [];
  const inquiry = p.isUpcoming ? `Hola! Avisame cuando ingrese ${p.name}, por favor.\n${p.url}` : productInquiry({ name: p.name, url: p.url, color: color?.name, size: size?.name });
  const step = "grid size-11 place-items-center disabled:opacity-35";
  const price = (
    <>
      <span className={p.onSale ? "font-bold text-accent" : "font-bold"}>{p.onSale && <span className="sr-only">Precio promocional: </span>}{formatARS(p.price)}</span>
      {p.onSale && <s className="text-graphite"><span className="sr-only">Precio anterior: </span>{formatARS(p.listPrice)}</s>}
    </>
  );

  return (
    <div className="grid gap-x-10 gap-y-6 md:grid-cols-[1.1fr_1fr] lg:grid-cols-[1.4fr_1fr] xl:gap-x-16">
      <div className="min-w-0 max-md:-mx-4"><Gallery images={p.images} name={p.name} target={target} /></div>

      <div className="min-w-0 md:sticky md:top-24 md:self-start">
        {title}
        <p className="nums mt-4 flex flex-wrap items-baseline gap-x-3 text-2xl [&_s]:text-lg">
          {price}
          {p.onSale && <span className="rounded-ui bg-accent px-2 py-1 text-sm leading-none font-bold text-on-accent">{discountPercent(p.listPrice, p.price)}% off</span>}
        </p>
        {p.net !== null && <p className="nums mt-1 text-sm text-graphite">Precio sin impuestos nacionales: {formatARS(p.net)}</p>}

        {p.isUpcoming && <p className="mt-5 border-l border-ink pl-4"><strong className="block">Próximo ingreso</strong>Todavía no se puede comprar. Escribinos y te avisamos cuando llegue.</p>}
        {!p.isUpcoming && !p.inStock && <p className="mt-5 border-l border-ink pl-4"><strong className="block">Agotado</strong>Por ahora no queda stock en ningún talle ni color. Consultanos si vuelve a ingresar.</p>}

        {colors.length > 0 && (
          <fieldset className="mt-6">
            <legend className="font-semibold">Color: <span className="font-normal">{color?.name}</span></legend>
            <div className="mt-2 -ml-1.5 flex flex-wrap">
              {colors.map((c) => {
                const out = buyable && !colorStock(c.id);
                return (
                  <label key={c.id} title={out ? `${c.name}, agotado` : c.name} className={`group relative grid size-12 place-items-center ${out ? "cursor-not-allowed" : "cursor-pointer"}`}>
                    <input type="radio" name={`${ids}-color`} value={c.id} checked={c.id === colorId} disabled={out} onChange={() => pickColor(c.id)} className="absolute inset-0 cursor-[inherit] opacity-0" />
                    <span aria-hidden className="relative size-8 overflow-hidden rounded-full border border-field outline-offset-3 outline-ink group-has-checked:outline-2 group-has-focus-visible:outline-4" style={{ backgroundColor: c.hex }}>
                      {out && <span className="absolute top-1/2 left-1/2 h-0.5 w-12 -translate-1/2 -rotate-45 bg-ink outline-1 outline-paper" />}
                    </span>
                    <span className="sr-only">{c.name}{out ? ", agotado" : ""}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {sizes.length > 0 && (
          <fieldset ref={sizeGroup} className="mt-5" aria-describedby={`${ids}-msg`}>
            <legend className="sr-only">Talle</legend>
            <div className="flex min-h-11 items-center justify-between gap-4">
              <p className="font-semibold"><span aria-hidden={sizes.length > 1 || undefined}>Talle{size ? ": " : ""}</span>{size && <span className="font-normal">{size.name}</span>}</p>
              {sizeChart && <button type="button" onClick={() => setChartOpen(true)} className="min-h-11 text-sm font-semibold underline underline-offset-4 hover:no-underline">Ver medidas</button>}
            </div>
            {sizes.length > 1 && (
              <div className="mt-1 flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const out = buyable && stockOf(colorId, s.id) < 1;
                  return (
                    <label key={s.id} className={`relative grid h-12 min-w-14 place-items-center overflow-hidden rounded-ui border px-3 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink ${out ? "cursor-not-allowed border-line text-graphite" : `cursor-pointer hover:border-ink ${message && missingSize ? "border-danger" : "border-field"} has-checked:border-ink has-checked:bg-ink has-checked:text-on-ink`}`}>
                      <input type="radio" name={`${ids}-talle`} value={s.id} checked={s.id === sizeId} disabled={out} onChange={() => { setSizeId(s.id); setMessage(""); }} className="absolute inset-0 cursor-[inherit] opacity-0" />
                      {s.name}
                      {out && <><span aria-hidden className="absolute top-1/2 left-1/2 h-px w-[150%] -translate-1/2 -rotate-40 bg-field" /><span className="sr-only">, agotado</span></>}
                    </label>
                  );
                })}
              </div>
            )}
            <p id={`${ids}-msg`} role="alert" className="mt-3 text-sm font-semibold text-danger empty:hidden">{message}</p>
            {soldOut.length > 0 && (
              <a href={whatsappUrl(p.whatsapp, `Hola! Avisame cuando vuelva a entrar ${p.name}, color ${color?.name}, talle ${soldOut.length === 1 ? soldOut[0]!.name : "(completar)"}.\n${p.url}`)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4 hover:no-underline">
                ¿No está tu talle? Pedinos que te avisemos<span className="sr-only"> por WhatsApp (se abre en otra pestaña)</span>
              </a>
            )}
          </fieldset>
        )}

        {buyable && (
          <>
            <p role="status" className="nums mt-3 min-h-6 text-sm">
              {variant && (left === 0 && inCart > 0 ? <span className="font-semibold">Ya tenés en el carrito todas las unidades disponibles.</span>
                : variant.stock > 0 && variant.stock <= p.lowStock ? <span className="font-semibold text-warn">{variant.stock === 1 ? "Queda 1" : `Quedan ${variant.stock}`}</span>
                : variant.stock > 0 ? <span className="text-ok">Con stock</span> : null)}
            </p>
            <div className="mt-2 flex gap-3">
              <div role="group" aria-label="Cantidad" className="flex h-13 shrink-0 items-center rounded-ui border border-field">
                <button type="button" aria-label="Restar una unidad" disabled={quantity <= 1} onClick={() => setQty(quantity - 1)} className={step}><Minus aria-hidden className="size-4" /></button>
                <output aria-label="Unidades" className="nums w-8 text-center font-semibold">{quantity}</output>
                <button type="button" aria-label="Sumar una unidad" disabled={!variant || quantity >= left} onClick={() => setQty(quantity + 1)} className={step}><Plus aria-hidden className="size-4" /></button>
              </div>
              <Button size="lg" onClick={addToCart} className="flex-1 max-md:hidden">Agregar al carrito</Button>
              <WhatsAppLink number={p.whatsapp} text={inquiry} className={buttonClass({ variant: "outline", size: "lg", className: "flex-1 px-4! md:hidden" })}>Consultar</WhatsAppLink>
            </div>
          </>
        )}
        <WhatsAppLink number={p.whatsapp} text={inquiry} className={buttonClass({ variant: buyable ? "outline" : "primary", size: "lg", className: `w-full ${buyable ? "mt-3 max-md:hidden" : "mt-6"}` })}>
          {p.isUpcoming ? "Avisame cuando ingrese" : buyable ? "Consultar por WhatsApp" : "Consultar reposición"}
        </WhatsAppLink>
        {p.shipping && <p className="mt-5 text-sm text-graphite">{p.shipping}</p>}
        <div className="mt-1 flex flex-wrap items-center gap-x-6 text-sm">
          <Link href="/cambios-y-devoluciones" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline">Cambios y devoluciones</Link>
          <ShareButton title={p.name} url={p.url} />
        </div>
      </div>

      {buyable && (
        <div data-buybar role="region" aria-label="Comprar" className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-4 border-t border-line bg-paper px-4 pt-3 pb-[calc(0.75rem+var(--hud)+env(safe-area-inset-bottom))] md:hidden">
          <p className="nums grid shrink-0 leading-tight [&_s]:text-sm">{price}</p>
          <Button size="lg" onClick={addToCart} className="min-w-0 flex-1 px-3!">{missingSize ? "Elegir talle" : "Agregar al carrito"}</Button>
        </div>
      )}
      {sizeChart && <Dialog open={chartOpen} onClose={() => setChartOpen(false)} title="Medidas de la prenda">{sizeChart}</Dialog>}
    </div>
  );
}
