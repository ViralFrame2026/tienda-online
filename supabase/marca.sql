-- Identidad de la tienda publicada: marca, textos de portada y de buscadores. Se puede volver a correr; pisa lo editado en el panel.
update public.store_settings set
  brand_name = 'Ochava', tagline = 'Ropa de esquina', logo_url = '/marca/ochava.svg', favicon_url = '/marca/ochava-icono.svg',
  hero_title = 'Ropa para la calle',
  hero_subtitle = 'Remeras, buzos y gorras para todos los días. Elegís el talle, armás el pedido y lo cerramos por WhatsApp.',
  seo_title = 'Ochava | Ropa urbana en Argentina',
  seo_description = 'Tienda online de ropa urbana: remeras, buzos y gorras con medidas en centímetros. Armás el pedido en la web y lo coordinás por WhatsApp.'
where id = 1;

update public.pages set seo_description = 'Qué es Ochava y cómo trabajamos: ropa urbana de venta directa, por WhatsApp.', content = $md$La ochava es la esquina cortada: el pedacito de vereda donde se cruzan dos calles y la gente se encuentra. De ahí sale el nombre.

Vendemos ropa urbana de forma directa. Elegís en la web y cerrás la compra hablando con nosotros por WhatsApp.

## Cómo trabajamos

- Publicamos el stock por talle y color.
- Mostramos las medidas en centímetros, para que compares con una prenda tuya.
- Confirmamos cada pedido a mano antes de cobrar.
- Coordinamos pago y entrega con vos.$md$ where slug = 'quienes-somos';

update public.categories c set description = v.d from (values
  ('remeras', 'Lisas o estampadas, en calce clásico, oversize o boxy. Cada ficha tiene su tabla de medidas en centímetros.'),
  ('buzos', 'Con capucha o cuello redondo, para media estación y para el frío.'),
  ('pantalones', 'Joggers, cargos y rectos. Medí cintura y largo de una prenda tuya y comparalos con la tabla.'),
  ('camperas', 'Abrigo para la calle, de la campera liviana a la de invierno.'),
  ('gorras', 'Para terminar el conjunto o tapar un mal día de pelo.'),
  ('accesorios', 'Lo que va con todo lo demás.'),
  ('ofertas', 'Prendas con precio promocional vigente. El precio de lista figura al lado.'),
  ('nuevos-ingresos', 'Lo último que entró a la tienda.')
) as v(slug, d) where c.slug = v.slug;
