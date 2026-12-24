-- Contenido inicial editable desde el panel. No son datos de demostración.
insert into public.categories (name, slug, description, rule, sort_order, image_url) values
  ('Remeras', 'remeras', 'Remeras de todos los calces.', 'manual', 10, '/demo/cat-remeras.webp'),
  ('Buzos', 'buzos', 'Buzos y hoodies.', 'manual', 20, '/demo/cat-buzos.webp'),
  ('Pantalones', 'pantalones', 'Pantalones y joggers.', 'manual', 30, '/demo/cat-pantalones.webp'),
  ('Camperas', 'camperas', 'Camperas y abrigos.', 'manual', 40, '/demo/cat-camperas.webp'),
  ('Gorras', 'gorras', 'Gorras y sombreros.', 'manual', 50, '/demo/cat-gorras.webp'),
  ('Accesorios', 'accesorios', 'Complementos.', 'manual', 60, null),
  ('Ofertas', 'ofertas', 'Productos con precio promocional vigente.', 'on_sale', 70, null),
  ('Nuevos ingresos', 'nuevos-ingresos', 'Lo último que entró.', 'new_arrivals', 80, null);

insert into public.sizes (name, sort_order) values
  ('XS', 10), ('S', 20), ('M', 30), ('L', 40), ('XL', 50), ('XXL', 60), ('Único', 100);
insert into public.colors (name, hex, sort_order) values
  ('Negro', '#111111', 10), ('Blanco', '#FFFFFF', 20), ('Gris', '#8A8D91', 30), ('Beige', '#D8C9B0', 40), ('Azul marino', '#1D2A44', 50), ('Verde', '#4C6152', 60);

insert into public.store_settings (id, tagline, hero_title, hero_subtitle, hero_image_url, announcement_text, benefits, shipping_summary, delivery_methods) values (1,
  'Indumentaria urbana',
  'Ropa para la calle',
  'Elegí tu talle, armá el pedido y lo cerramos juntos por WhatsApp.',
  '/demo/hero.webp',
  'Comprás por WhatsApp, sin intermediarios',
  '[{"title":"Atención directa","text":"Hablás con quien vende. Coordinamos pago y entrega por WhatsApp."},
    {"title":"Stock por talle y color","text":"La disponibilidad que ves se controla de nuevo al armar el pedido."},
    {"title":"Medidas en centímetros","text":"Compará la guía con una prenda tuya antes de elegir."}]',
  'El costo y el plazo de entrega se coordinan por WhatsApp antes de confirmar el pedido.',
  '{"A coordinar","Envío a domicilio","Retiro en persona"}');

insert into public.pages (slug, title, sort_order, seo_description, content) values
('quienes-somos', 'Quiénes somos', 10, 'Conocé la marca.', $md$Somos una tienda de indumentaria que vende de forma directa: elegís en la web y cerrás la compra hablando con nosotros por WhatsApp.

## Cómo trabajamos

- Publicamos el stock real por talle y color.
- Confirmamos cada pedido a mano antes de cobrar.
- Coordinamos pago y entrega con vos, sin intermediarios.

*Podés reemplazar este texto con la historia de la marca desde el panel de administración.*$md$),
('contacto', 'Contacto', 20, 'Escribinos por WhatsApp.', $md$La forma más rápida de contactarnos es WhatsApp. Consultanos por talles, disponibilidad, envíos o el estado de tu pedido.

Si ya hiciste un pedido, tené a mano su número: empieza con **P** y figura en el mensaje que enviaste.$md$),
('preguntas-frecuentes', 'Preguntas frecuentes', 30, 'Cómo comprar, pagar y recibir tu pedido.', $md$## ¿Cómo compro?

Agregá productos al carrito, completá tus datos y tocá **Finalizar compra por WhatsApp**. Se abre un chat con el resumen listo: revisalo y envialo.

## ¿El pedido queda confirmado al enviar el mensaje?

No. El pedido queda **pendiente** hasta que el vendedor te responda y lo confirme. Recién ahí se reserva y descuenta el stock.

## ¿Cómo pago?

El sitio no cobra ni pide datos de tarjetas. El medio de pago se acuerda por WhatsApp.

## ¿Los precios pueden cambiar?

El pedido registra los precios vigentes en el momento en que lo generás.

## No se abrió WhatsApp, ¿qué hago?

En la pantalla del pedido podés copiar el resumen completo y pegarlo en el chat.

## ¿Qué talle elijo?

Mirá la [guía de talles](/guia-de-talles) y compará las medidas con una prenda que ya te quede bien.$md$),
('envios', 'Envíos', 40, 'Cómo coordinamos la entrega de tu pedido.', $md$La entrega se coordina por WhatsApp después de recibir tu pedido.

## Costo y plazo

Dependen de tu localidad y del medio elegido. Te los informamos **antes** de confirmar la compra.

## Qué datos necesitamos

Nombre, localidad, código postal y dirección. Podés completarlos al armar el pedido o pasarlos por chat.$md$),
('cambios-y-devoluciones', 'Cambios y devoluciones', 50, 'Cambios de talle, devoluciones y derecho de arrepentimiento.', $md$## Derecho de arrepentimiento

Si compraste a distancia, podés revocar la compra dentro de los **10 días corridos** desde que recibiste el producto o desde la celebración del contrato, lo que ocurra último, sin dar explicaciones y sin costo (art. 34 de la Ley 24.240 y arts. 1110 y siguientes del Código Civil y Comercial). Podés iniciarlo desde el [botón de arrepentimiento](/arrepentimiento).

## Cambios de talle o color

Escribinos por WhatsApp con el número de pedido. Los cambios dependen del stock disponible.

## Productos con fallas

Contactanos apenas la detectes y mandanos fotos. Se aplica la garantía legal de la Ley 24.240.$md$),
('privacidad', 'Política de privacidad', 60, 'Qué datos usamos y para qué.', $md$## Qué datos recibimos

- **Pedidos:** nombre, teléfono, localidad, código postal, dirección y observaciones, solo si los completás.
- **Novedades:** tu email, si te suscribís.
- **Solicitudes de arrepentimiento:** nombre, contacto y número de pedido.

El sitio no solicita ni almacena datos de tarjetas.

## Para qué los usamos

Para preparar, entregar y dar seguimiento a tu pedido, responder solicitudes y, si te suscribiste, enviarte novedades. No vendemos tus datos.

## Dónde se guardan

En la base de datos de la tienda, alojada por un proveedor de infraestructura que puede encontrarse fuera de la Argentina. La conversación de WhatsApp se rige además por las condiciones de ese servicio.

## Almacenamiento en tu dispositivo

El carrito se guarda en tu navegador para que no lo pierdas. No usamos cookies publicitarias.

## Tus derechos

Podés pedir acceso, rectificación, actualización o supresión de tus datos (Ley 25.326) escribiéndonos por los medios de [contacto](/contacto). La Agencia de Acceso a la Información Pública es la autoridad de control de esa ley y recibe denuncias por su incumplimiento.$md$),
('terminos-y-condiciones', 'Términos y condiciones', 70, 'Condiciones de uso y de compra.', $md$## Modalidad de compra

El sitio permite armar un pedido y enviarlo por WhatsApp. **Generar el pedido o enviar el mensaje no confirma la venta**: la compra se perfecciona cuando el vendedor confirma disponibilidad, precio total, medio de pago y entrega.

## Precios

Están expresados en pesos argentinos e incluyen impuestos. El costo de envío se informa por separado antes de confirmar.

## Disponibilidad

El stock se controla al generar el pedido y se descuenta cuando el vendedor lo confirma. Si entre ambos momentos se agota, te avisamos para que elijas una alternativa o canceles sin costo.

## Imágenes y medidas

Los colores pueden variar según la pantalla. Las medidas son aproximadas.

## Cambios y arrepentimiento

Consultá [cambios y devoluciones](/cambios-y-devoluciones).

## Ley aplicable

Rigen las leyes de la República Argentina, en particular la Ley 24.240 de Defensa del Consumidor.$md$);
