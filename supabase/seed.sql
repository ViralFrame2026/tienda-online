-- DATOS DE DEMOSTRACIÓN. Todo queda marcado is_demo / is_example y se borra desde
-- Panel → Configuración → Datos de demostración. Precios, stock y medidas son ficticios.
do $$
declare
  chart_tee uuid; chart_hood uuid; d_basic uuid; d_urban uuid; d_peace uuid; col uuid; p uuid; r record;
begin
  if exists (select 1 from public.products where is_demo) then return; end if;

  insert into public.size_charts (name, garment_type, measurements, notes, is_example, sort_order) values
    ('Remera (ejemplo)', 'Remera', '{chest_width,total_length,sleeve_length,shoulder_width}', 'MEDIDAS DE EJEMPLO. Reemplazalas por las reales.', true, 10) returning id into chart_tee;
  insert into public.size_charts (name, garment_type, measurements, notes, is_example, sort_order) values
    ('Buzo (ejemplo)', 'Buzo', '{chest_width,total_length,sleeve_length}', 'MEDIDAS DE EJEMPLO. Reemplazalas por las reales.', true, 20) returning id into chart_hood;
  insert into public.size_measurements (size_chart_id, size_id, measurement, value_cm)
    select chart_tee, s.id, m.k, m.base + m.step * (row_number() over (partition by m.k order by s.sort_order) - 1)
    from public.sizes s cross join (values ('chest_width', 50, 3), ('total_length', 68, 2), ('sleeve_length', 20, 1), ('shoulder_width', 46, 2)) m(k, base, step)
    where s.name in ('S','M','L','XL');
  insert into public.size_measurements (size_chart_id, size_id, measurement, value_cm)
    select chart_hood, s.id, m.k, m.base + m.step * (row_number() over (partition by m.k order by s.sort_order) - 1)
    from public.sizes s cross join (values ('chest_width', 58, 3), ('total_length', 68, 2), ('sleeve_length', 58, 1)) m(k, base, step)
    where s.name in ('S','M','L','XL');

  insert into public.designs (name, slug, is_demo) values ('Liso', 'liso', true) returning id into d_basic;
  insert into public.designs (name, slug, is_demo) values ('Urban', 'urban', true) returning id into d_urban;
  insert into public.designs (name, slug, is_demo) values ('Peace', 'peace', true) returning id into d_peace;
  insert into public.collections (name, slug, description, image_url, is_featured, is_demo) values
    ('Esenciales', 'esenciales', 'Colección de demostración: básicos para todos los días.', '/demo/coleccion.webp', true, true) returning id into col;

  for r in select * from (values
    ('Remera Oversize', 'remera-oversize', 'remeras', d_urban, chart_tee, 32000, 26900, true, true, 'OVR', '{Blanco,Negro}'::text[], '{S,M,L,XL}'::text[], '{oversize-1,oversize-2}'::text[],
      'Calce amplio con hombro caído.'),
    ('Remera Classic', 'remera-classic', 'remeras', d_basic, chart_tee, 25000, null, true, false, 'CLA', '{Blanco,Negro,Gris}', '{S,M,L,XL}', '{classic-1,classic-2}',
      'Calce recto y cuello redondo.'),
    ('Remera Boxy', 'remera-boxy', 'remeras', d_peace, chart_tee, 29500, null, false, true, 'BOX', '{Negro}', '{S,M,L}', '{boxy-1,boxy-2}',
      'Calce cuadrado y largo corto, con estampa frontal.'),
    ('Buzo Oversize', 'buzo-oversize', 'buzos', d_basic, chart_hood, 58000, 49900, true, true, 'BUZ', '{Blanco,Gris}', '{S,M,L,XL}', '{buzo-1,buzo-2}',
      'Buzo con capucha y bolsillo canguro, calce amplio.'),
    ('Gorra Urban', 'gorra-urban', 'gorras', d_urban, null::uuid, 19900, null, false, false, 'GOR', '{Blanco,Gris}', '{Único}', '{gorra-1,gorra-2}',
      'Gorra con visera curva y ajuste trasero.')
  ) t(name, slug, cat, design, chart, price, sale, feat, isnew, sku, cols, szs, imgs, descr)
  loop
    insert into public.products (name, slug, description, category_id, design_id, size_chart_id, price, sale_price, composition, care_instructions,
        status, is_featured, is_new, is_demo)
      values (r.name, r.slug, r.descr || E'\n\nProducto de demostración: no es mercadería real y no está a la venta.',
        (select id from public.categories where slug = r.cat), r.design, r.chart, r.price, r.sale,
        'Dato de ejemplo: completar con la composición real.', 'Dato de ejemplo: completar con las instrucciones de la etiqueta.',
        'published', r.feat, r.isnew, true) returning id into p;
    insert into public.product_images (product_id, url, alt, sort_order, color_id)
      select p, '/demo/' || i.f || '.webp', r.name || ' (imagen de demostración, vista ' || i.n || ')', i.n,
        case when r.slug in ('buzo-oversize','gorra-urban') then (select id from public.colors where name = r.cols[i.n]) end
      from unnest(r.imgs) with ordinality i(f, n);
    insert into public.product_variants (product_id, color_id, size_id, sku, stock)
      select p, c.id, s.id, 'DEMO-' || r.sku || '-' || upper(left(c.name, 3)) || '-' || case s.name when 'Único' then 'U' else s.name end,
        case when s.name = 'XL' and c.name = 'Negro' then 0 when s.name = 'S' then 2 else 8 end
      from public.colors c cross join public.sizes s where c.name = any (r.cols) and s.name = any (r.szs);
    insert into public.inventory_movements (variant_id, sku, type, quantity, stock_after, reason)
      select id, sku, 'restock', stock, stock, 'Stock inicial de demostración' from public.product_variants where product_id = p and stock > 0;
    if r.feat then insert into public.product_collections values (p, col); end if;
  end loop;
end $$;
