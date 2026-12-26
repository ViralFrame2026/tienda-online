"use client";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createOrder, quoteCart, type CustomerInput, type Quote } from "@/app/(store)/actions";
import { RecentlyViewed } from "@/components/store/recently-viewed";
import { Button, buttonClass } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { formatARS } from "@/lib/format";
import { CartLine } from "./cart-line";
import { useCart } from "./cart-provider";

const summaryClass = "flex min-h-12 list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden";
const COUPON_ERROR = (c: NonNullable<Quote["coupon"]>) =>
  c.reason === "MIN_SUBTOTAL" ? `Este cupón requiere una compra mínima de ${formatARS(c.min_subtotal ?? 0)}.` : c.reason === "RATE_LIMITED" ? "Demasiados intentos. Probá más tarde." : "El cupón no existe o está vencido.";

export function Checkout({ deliveryMethods, shippingSummary }: { deliveryMethods: string[]; shippingSummary: string }) {
  const { items, ready, subtotal, sync, clear } = useCart();
  const router = useRouter();
  const [quote, setQuote] = useState<{ key: string; data: Quote | null } | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [leaving, setLeaving] = useState(false);
  const attempt = useRef({ payload: "", key: "" });
  const sending = useRef(false);
  const address = useRef<HTMLDetailsElement>(null);

  const lines = useMemo(() => items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })), [items]);
  const key = useMemo(() => JSON.stringify([lines, coupon]), [lines, coupon]);

  // Recalcula en el servidor cada vez que cambia el carrito: precios, stock y cupón vigentes.
  useEffect(() => {
    if (!ready || lines.length === 0) return;
    let alive = true;
    const t = setTimeout(async () => {
      const data = await quoteCart(lines, coupon).catch(() => null);
      if (!alive) return;
      setQuote({ key, data });
      if (data) sync(data.lines.map((l) => ({ variantId: l.variant_id, price: l.unit_price, stock: l.stock })));
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [ready, lines, coupon, key, sync]);

  if (!ready || leaving) return <p role="status" className="py-16 text-graphite">{leaving ? "Preparando tu pedido…" : "Cargando tu carrito…"}</p>;
  if (items.length === 0) return (
    <div className="grid justify-items-start gap-5 py-10">
      <p className="text-lg">Todavía no agregaste productos.</p>
      <Link href="/productos" className={buttonClass({ size: "lg" })}>Ver productos</Link>
      <RecentlyViewed className="mt-10 w-full" />
    </div>
  );

  const current = quote?.key === key ? quote : null;
  const data = current?.data ?? null;
  const issues = data?.issues ?? [];
  const checking = !current;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return; // doble clic
    sending.current = true;
    setError("");
    const customer = Object.fromEntries(new FormData(e.currentTarget)) as CustomerInput;
    // La misma compra reintentada conserva su clave: el servidor devuelve el pedido ya creado.
    const payload = JSON.stringify([lines, coupon, customer]);
    if (attempt.current.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
    // La pestaña se abre dentro del clic; si se abriera después, el navegador la bloquearía.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    start(async () => {
      try {
        const res = await createOrder({ items: lines, customer, coupon, idempotencyKey: attempt.current.key, expectedTotal: data?.total ?? subtotal });
        if (!res.ok) {
          tab?.close();
          setError(res.error);
          if (res.quote) {
            setQuote({ key, data: res.quote });
            sync(res.quote.lines.map((l) => ({ variantId: l.variant_id, price: l.unit_price, stock: l.stock })));
          }
          return;
        }
        if (tab && res.whatsappUrl) tab.location.replace(res.whatsappUrl); else tab?.close();
        setLeaving(true);
        router.push(`/pedido/${res.token}`);
        clear();
      } catch {
        tab?.close();
        setError("Se cortó la conexión. Tocá de nuevo: no se va a duplicar el pedido.");
      } finally {
        sending.current = false;
      }
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:gap-16">
      <section aria-labelledby="articulos">
        <h2 id="articulos" className="sr-only">Artículos</h2>
        <ul>{items.map((i) => <CartLine key={i.variantId} item={i} issue={issues.find((x) => x.variant_id === i.variantId)} allowVariantChange />)}</ul>
        <Link href="/productos" className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Seguir comprando</Link>
      </section>

      <form onSubmit={submit} className="grid content-start gap-7 lg:sticky lg:top-24 lg:self-start" aria-label="Finalizar compra">
        <fieldset className="grid gap-4">
          <legend className="mb-1 text-lg font-bold">Tus datos</legend>
          <p className="text-sm text-graphite">Son opcionales: lo que falte lo completás en el chat.</p>
          <Input label="Nombre" name="name" autoComplete="name" maxLength={120} />
          <Input label="Teléfono" name="phone" type="tel" autoComplete="tel" maxLength={40} hint="Para escribirte si se corta el chat." />
          <Select label="Método de entrega" name="delivery_method" hint={shippingSummary} onChange={(e) => { if (address.current && /env[ií]o|domicilio/i.test(e.target.value)) address.current.open = true; }}>{deliveryMethods.map((m) => <option key={m}>{m}</option>)}</Select>
          <details ref={address} className="group border-y border-line">
            <summary className={summaryClass}>Dirección y observaciones<ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" /></summary>
            <div className="grid gap-4 pt-1 pb-5">
          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <Input label="Localidad" name="locality" autoComplete="address-level2" maxLength={120} />
            <Input label="Código postal" name="postal_code" autoComplete="postal-code" maxLength={12} />
          </div>
          <Input label="Dirección" name="address" autoComplete="street-address" maxLength={200} />
          <Textarea label="Observaciones" name="notes" rows={2} maxLength={500} />
            </div>
          </details>
        </fieldset>

        <details className="group -mt-7 border-b border-line">
          <summary className={summaryClass}>Tengo un cupón<ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" /></summary>
          <div className="grid grid-cols-[1fr_auto] items-end gap-2 pt-1 pb-5">
          <Input label="Cupón" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} maxLength={30} autoComplete="off"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setCoupon(couponInput.trim()); } }} />
          <Button variant="outline" onClick={() => setCoupon(couponInput.trim())}>Aplicar</Button>
          {data?.coupon && <p role="status" className={`col-span-2 text-sm font-medium ${data.coupon.valid ? "text-ok" : "text-danger"}`}>{data.coupon.valid ? `Cupón ${data.coupon.code} aplicado.` : COUPON_ERROR(data.coupon)}</p>}
          {coupon && <button type="button" className="col-span-2 min-h-8 justify-self-start text-sm underline underline-offset-4" onClick={() => { setCoupon(""); setCouponInput(""); }}>Quitar cupón</button>}
          </div>
        </details>

        <div className="grid gap-3">
          <dl className="nums grid gap-1.5">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatARS(data?.subtotal ?? subtotal)}</dd></div>
            {data && data.discount > 0 && <div className="flex justify-between text-ok"><dt>Descuento</dt><dd>-{formatARS(data.discount)}</dd></div>}
            <div className="flex justify-between text-sm text-graphite"><dt>Envío</dt><dd>A coordinar</dd></div>
            <div className="mt-1 flex justify-between text-xl font-bold"><dt>Total</dt><dd data-testid="cart-total">{formatARS(data?.total ?? subtotal)}</dd></div>
          </dl>
          {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          {current && !data && <p role="alert" className="text-sm text-danger">No pudimos verificar el stock. Se vuelve a controlar al finalizar.</p>}
          {data?.has_demo && <p className="text-sm font-medium text-warn">Tu carrito tiene productos de demostración: no son mercadería real.</p>}
          <Button type="submit" size="lg" className="w-full" pending={pending} disabled={checking || issues.length > 0 || data?.coupon?.valid === false}>Finalizar compra por WhatsApp</Button>
          <p className="text-sm text-graphite">Se abre WhatsApp con el resumen listo para que lo revises y lo envíes. El pedido queda pendiente hasta que el vendedor lo confirme.</p>
        </div>
      </form>
    </div>
  );
}
