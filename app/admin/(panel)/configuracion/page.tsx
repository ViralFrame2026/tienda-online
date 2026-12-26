import { absolute } from "@/components/store/seo";
import Link from "next/link";
import { Area, Benefits, Check, Colors, DeleteDemo, DeliveryMethods, Picture, Section, Text, WhatsAppNumber } from "@/components/admin/ops/settings-forms";
import type { SettingsSection } from "./actions";
import { PageHeader } from "@/components/admin/ui";
import { must } from "@/lib/action";
import { requireStaff } from "@/lib/auth";
import type { Benefit } from "@/lib/catalog";
import { sessionClient } from "@/lib/supabase/server";

export const metadata = { title: "Configuración" };
const NAV = [["marca", "Marca"], ["colores", "Colores"], ["whatsapp", "WhatsApp"], ["contacto", "Contacto y datos legales"], ["redes", "Redes"], ["portada", "Portada"], ["envios", "Envíos"], ["buscadores", "Buscadores"], ["precios", "Precios"], ["novedades", "Novedades"], ["demo", "Demostración"]] as const;

export default async function SettingsPage() {
  await requireStaff("admin");
  const db = await sessionClient();
  const [s, products, orders] = await Promise.all([
    db.from("store_settings").select("*").eq("id", 1).single().then(must),
    db.from("products").select("id", { count: "exact", head: true }).eq("is_demo", true),
    db.from("orders").select("id", { count: "exact", head: true }).eq("is_demo", true),
  ]);
  if (!s) throw new Error("Falta la fila de configuración de la tienda");
  must(products); must(orders);
  const benefits = Array.isArray(s.benefits) ? (s.benefits as unknown as Benefit[]) : [];
  const props = (id: string, section: SettingsSection, ...keys: (keyof typeof s)[]) => ({ id, section, version: JSON.stringify(keys.map((k) => s[k])) });
  return (
    <>
      <PageHeader title="Configuración" description="Cada sección se guarda por separado y se ve en la tienda al instante." />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_12rem]">
        <nav aria-label="Secciones" className="lg:sticky lg:top-6 lg:order-last">
          <ul className="flex flex-wrap gap-x-4 lg:grid lg:border-l lg:border-line">
            {NAV.map(([id, label]) => <li key={id}><a href={`#${id}`} className="flex min-h-11 items-center text-sm font-medium text-graphite underline underline-offset-4 hover:text-ink lg:min-h-9 lg:px-4 lg:no-underline">{label}</a></li>)}
          </ul>
        </nav>
        <div className="grid min-w-0 gap-5">
          <Section {...props("marca", "brand", "brand_name", "tagline", "logo_url", "favicon_url")} title="Marca">
            <Text label="Nombre de la marca" name="brand_name" defaultValue={s.brand_name} required maxLength={60} />
            <Text label="Bajada" name="tagline" defaultValue={s.tagline} maxLength={120} hint="Una frase corta que acompaña al nombre." />
            <Picture label="Logo" name="logo_url" value={s.logo_url} maxSide={800} hint="Con fondo transparente. Sin logo se muestra el nombre." />
            <Picture label="Ícono de la pestaña" name="favicon_url" value={s.favicon_url} maxSide={256} hint="Cuadrado, de 256 px o más." />
          </Section>
          <Section {...props("colores", "colors", "color_accent", "color_ink", "color_paper")} title="Colores" description="Se aplican a la tienda y a este panel.">
            <Colors initial={{ color_ink: s.color_ink, color_paper: s.color_paper, color_accent: s.color_accent }} />
          </Section>
          <Section {...props("whatsapp", "whatsapp", "whatsapp_number", "whatsapp_float_message", "order_greeting", "order_closing")} title="WhatsApp" description="Todas las ventas se cierran por este número.">
            <WhatsAppNumber value={`+${s.whatsapp_number}`} />
            <Area label="Mensaje del botón flotante" name="whatsapp_float_message" defaultValue={s.whatsapp_float_message} maxLength={300} hint="Es el texto que aparece ya escrito al abrir el chat." />
            <Area label="Saludo del pedido" name="order_greeting" defaultValue={s.order_greeting} maxLength={300} required />
            <Area label="Cierre del pedido" name="order_closing" defaultValue={s.order_closing} maxLength={300} />
          </Section>
          <Section {...props("contacto", "contact", "contact_email", "contact_address", "business_hours", "legal_name", "tax_id")} title="Contacto y datos legales" description="La Ley de Defensa del Consumidor pide informar quién vende, su domicilio y su CUIT en las ventas a distancia. Los campos vacíos no se muestran.">
            <Text label="Razón social o nombre del titular" name="legal_name" defaultValue={s.legal_name} maxLength={160} />
            <Text label="CUIT" name="tax_id" defaultValue={s.tax_id} maxLength={13} inputMode="numeric" placeholder="20-12345678-3" />
            <Text label="Domicilio" name="contact_address" defaultValue={s.contact_address} maxLength={200} />
            <Text label="Email de contacto" name="contact_email" type="email" defaultValue={s.contact_email} maxLength={254} />
            <div className="full"><Text label="Horario de atención" name="business_hours" defaultValue={s.business_hours} maxLength={200} placeholder="Lunes a viernes de 10 a 18" /></div>
          </Section>
          <Section {...props("redes", "social", "instagram_url", "facebook_url", "tiktok_url", "youtube_url")} title="Redes sociales" description="Pegá el enlace al perfil. Las redes vacías no se muestran.">
            <Text label="Instagram" name="instagram_url" type="url" defaultValue={s.instagram_url} maxLength={200} placeholder="https://instagram.com/tumarca" />
            <Text label="Facebook" name="facebook_url" type="url" defaultValue={s.facebook_url} maxLength={200} placeholder="https://facebook.com/tumarca" />
            <Text label="TikTok" name="tiktok_url" type="url" defaultValue={s.tiktok_url} maxLength={200} placeholder="https://tiktok.com/@tumarca" />
            <Text label="YouTube" name="youtube_url" type="url" defaultValue={s.youtube_url} maxLength={200} placeholder="https://youtube.com/@tumarca" />
          </Section>
          <Section {...props("portada", "home", "announcement_text", "hero_title", "hero_subtitle", "hero_image_url", "hero_cta_label", "hero_cta_href", "benefits")} title="Portada">
            <div className="full"><Text label="Barra de anuncio" name="announcement_text" defaultValue={s.announcement_text} maxLength={140} hint="Franja superior de la tienda. Dejala vacía para ocultarla." /></div>
            <Text label="Título principal" name="hero_title" defaultValue={s.hero_title} maxLength={90} />
            <Area label="Subtítulo" name="hero_subtitle" defaultValue={s.hero_subtitle} maxLength={240} />
            <Text label="Texto del botón" name="hero_cta_label" defaultValue={s.hero_cta_label} required maxLength={40} />
            <Text label="Enlace del botón" name="hero_cta_href" defaultValue={s.hero_cta_href} required maxLength={300} hint="Una dirección de la tienda, por ejemplo /productos." />
            <div className="full"><Picture label="Imagen principal" name="hero_image_url" value={s.hero_image_url} maxSide={2400} hint="Horizontal, de 1600 px de ancho o más." /></div>
            <Benefits initial={benefits} />
          </Section>
          <Section {...props("envios", "shipping", "shipping_summary", "delivery_methods")} title="Envíos" description="El costo final se coordina por WhatsApp y se carga en cada pedido.">
            <div className="full"><Area label="Resumen para el producto y el carrito" name="shipping_summary" defaultValue={s.shipping_summary} maxLength={400} /></div>
            <DeliveryMethods initial={s.delivery_methods} />
            <p className="full text-sm">El detalle de envíos, cambios y privacidad se edita en <Link href="/admin/paginas" className="font-semibold underline underline-offset-4">Páginas</Link>.</p>
          </Section>
          <Section {...props("buscadores", "seo", "seo_title", "seo_description")} title="Buscadores" description="Cómo aparece la portada en Google y al compartir el enlace.">
            <Text label="Título" name="seo_title" defaultValue={s.seo_title} maxLength={90} hint="Ideal: hasta 60 caracteres. Vacío: marca y bajada." />
            <Area label="Descripción" name="seo_description" defaultValue={s.seo_description} maxLength={300} hint="Ideal: hasta 155 caracteres. Vacía: subtítulo de la portada." />
            <div className="full text-sm"><p className="font-semibold">Catálogo para Google e Instagram</p><p className="mt-1 text-graphite">Cargá esta dirección en Google Merchant Center o en el Administrador de ventas de Meta: publica tus productos y se actualiza sola. No incluye los de demostración.</p><p className="mt-1 break-all select-all">{absolute("/catalogo.xml")}</p></div>
          </Section>
          <Section {...props("precios", "prices", "show_net_price", "vat_rate")} title="Precios" description="La Ley 27.743 y sus normas reglamentarias piden que ciertos vendedores informen, junto al precio final, el importe sin impuestos nacionales. Consultá con tu contador si te corresponde: depende de tu condición fiscal.">
            <Check label='Mostrar "Precio sin impuestos nacionales"' name="show_net_price" defaultChecked={s.show_net_price} hint="Se calcula descontando el IVA del precio publicado." />
            <Text label="Alícuota de IVA (%)" name="vat_rate" defaultValue={String(s.vat_rate).replace(".", ",")} inputMode="decimal" required maxLength={5} hint="La general es 21. No cambia los precios que cobrás." />
          </Section>
          <Section {...props("novedades", "newsletter", "newsletter_enabled")} title="Novedades" description="Formulario para dejar el email al pie de la tienda.">
            <div className="full"><Check label="Mostrar el formulario de novedades" name="newsletter_enabled" defaultChecked={s.newsletter_enabled} /><Link href="/admin/suscriptores" className="text-sm font-semibold underline underline-offset-4">Ver suscriptores</Link></div>
          </Section>
          <Section {...props("demo", "demo", "show_demo_products")} title="Datos de demostración" description="Productos ficticios para probar la tienda. Ocultalos o borralos antes de empezar a vender.">
            <div className="full"><Check label="Mostrar los productos de demostración en la tienda" name="show_demo_products" defaultChecked={s.show_demo_products} hint={`Hay ${products.count ?? 0} cargados.`} /></div>
          </Section>
          <div className="rounded-ui border border-danger/40 bg-paper p-5">
            <h3 className="font-bold">Borrar la demostración</h3>
            <p className="mt-1 mb-4 max-w-prose text-sm text-graphite">Elimina de una vez los productos, pedidos y guías de ejemplo. La imagen de portada de ejemplo se cambia en Portada.</p>
            <DeleteDemo products={products.count ?? 0} orders={orders.count ?? 0} />
          </div>
        </div>
      </div>
    </>
  );
}
