import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/cart/copy-button";
import { buttonClass } from "@/components/ui/button";
import { ORDER_STATUS_LABEL } from "@/lib/domain";
import { formatARS, formatDateTime } from "@/lib/format";
import { getPublicOrder } from "@/lib/order-view";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const view = await getPublicOrder((await params).token);
  if (!view) notFound();
  const { order: o, message, url } = view;
  const isPending = o.status === "pending";
  return (
    <div className="shell grid gap-10 py-8 md:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:gap-16">
      <div className="grid content-start gap-6">
        <div>
          <h1 className="display text-4xl md:text-5xl">{isPending ? "Último paso: envialo por WhatsApp" : ORDER_STATUS_LABEL[o.status]}</h1>
          <p className="mt-4 max-w-prose text-lg">
            {isPending ? <>Registramos tu pedido <strong className="nums">#{o.code}</strong> como pendiente. Mandanos el resumen para que podamos confirmarlo. Si ya lo enviaste, listo: te respondemos por el chat.</>
              : o.status === "cancelled" ? <>El pedido <strong className="nums">#{o.code}</strong> fue cancelado. Si tenés dudas, escribinos.</>
              : <>Este es el estado actual de tu pedido <strong className="nums">#{o.code}</strong>.</>}
          </p>
        </div>
        {isPending && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass({ size: "lg" })} data-testid="open-whatsapp">Abrir WhatsApp</a>
              <CopyButton text={message} />
            </div>
            <p className="max-w-prose text-sm text-graphite">¿No se abrió? Copiá el pedido y pegalo en el chat. No reservamos stock hasta confirmar la venta con vos.</p>
          </>
        )}
        <section aria-labelledby="mensaje">
          <h2 id="mensaje" className="mb-2 font-bold">Mensaje del pedido</h2>
          <pre data-testid="order-message" className="max-h-96 overflow-auto rounded-ui bg-mist p-5 font-sans text-sm whitespace-pre-wrap" tabIndex={0}>{message}</pre>
        </section>
        <div>
          <p className="max-w-prose text-sm text-graphite">Guardá la dirección de esta página para ver el estado de tu pedido cuando quieras.</p>
          <Link href="/productos" className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:no-underline">Seguir mirando la tienda</Link>
        </div>
      </div>
      <aside aria-labelledby="resumen" className="content-start border-t border-ink pt-5">
        <h2 id="resumen" className="text-lg font-bold">Resumen</h2>
        <p className="mb-5 text-sm text-graphite">{formatDateTime(o.created_at)} · {ORDER_STATUS_LABEL[o.status]}</p>
        <ul className="grid gap-4">
          {o.items.map((i) => (
            <li key={i.sku} className="grid grid-cols-[4rem_1fr_auto] gap-3 text-sm">
              <div className="relative aspect-4/5 overflow-hidden rounded-ui bg-mist">{i.image_url && <Image src={i.image_url} alt="" fill sizes="64px" className="object-cover" />}</div>
              <div><p className="font-semibold">{i.product_name}</p><p className="text-graphite">{i.color_name}, talle {i.size_name}</p><p className="nums text-graphite">{i.quantity} × {formatARS(i.unit_price)}</p></div>
              <p className="nums font-semibold">{formatARS(i.line_total)}</p>
            </li>
          ))}
        </ul>
        <dl className="nums mt-5 grid gap-1.5 border-t border-line pt-4">
          {o.discount > 0 && <div className="flex justify-between text-sm"><dt>Descuento {o.coupon_code}</dt><dd>-{formatARS(o.discount)}</dd></div>}
          {o.shipping_cost > 0 && <div className="flex justify-between text-sm"><dt>Envío</dt><dd>{formatARS(o.shipping_cost)}</dd></div>}
          <div className="flex justify-between text-xl font-bold"><dt>Total</dt><dd>{formatARS(o.total)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
