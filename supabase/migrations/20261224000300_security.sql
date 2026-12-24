-- Vista de catálogo, RLS, permisos y Storage. Principio: todo cerrado, se abre lo mínimo.

create view public.catalog_products with (security_invoker = true) as
select p.id, p.name, p.slug, p.description, p.category_id, p.design_id, p.is_featured, p.is_new, p.is_upcoming, p.is_demo,
  p.sold_count, p.published_at, p.updated_at, p.search_text, p.price as list_price,
  public.effective_price(p) as price, public.effective_price(p) < p.price as on_sale,
  coalesce(v.total_stock, 0) as total_stock,
  (coalesce(v.total_stock, 0) > 0 and not p.is_upcoming) as in_stock,
  coalesce(v.size_ids, '{}') as size_ids, coalesce(v.color_ids, '{}') as color_ids,
  coalesce(v.colors, '[]') as colors,
  coalesce((select array_agg(pc.collection_id) from public.product_collections pc where pc.product_id = p.id), '{}') as collection_ids,
  coalesce((select array_agg(pt.tag_id) from public.product_tags pt where pt.product_id = p.id), '{}') as tag_ids,
  coalesce((select jsonb_agg(jsonb_build_object('url', i.url, 'alt', i.alt) order by i.sort_order, i.created_at)
    from (select * from public.product_images i0 where i0.product_id = p.id order by i0.sort_order, i0.created_at limit 2) i), '[]') as images
from public.products p
left join lateral (
  select sum(pv.stock)::int as total_stock,
    -- Los filtros por talle y color solo encuentran variantes con stock.
    array_agg(distinct pv.size_id) filter (where pv.stock > 0) as size_ids,
    array_agg(distinct pv.color_id) filter (where pv.stock > 0) as color_ids,
    (select jsonb_agg(jsonb_build_object('name', c.name, 'hex', c.hex) order by c.sort_order)
      from public.colors c where c.id = any (array_agg(pv.color_id))) as colors
  from public.product_variants pv where pv.product_id = p.id and pv.is_active
) v on true
where p.status = 'published';

-- ───────── RLS ─────────
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
alter table private.rate_limits enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all tables in schema private from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Lectura pública
grant select on public.categories, public.collections, public.designs, public.tags, public.sizes, public.colors, public.size_charts,
  public.size_measurements, public.products, public.product_images, public.product_variants, public.product_collections, public.product_tags,
  public.store_settings, public.pages, public.catalog_products to anon, authenticated;
grant execute on function private.staff_role(), private.is_staff(), private.is_admin(), private.show_demo(), private.normalize(text) to anon, authenticated, service_role;
grant execute on function public.effective_price(public.products) to anon, authenticated;

create policy read_visible on public.categories for select using (is_visible or (select private.is_staff()));
create policy read_visible on public.collections for select using ((is_visible and (not is_demo or (select private.show_demo()))) or (select private.is_staff()));
create policy read_visible on public.designs for select using ((is_visible and (not is_demo or (select private.show_demo()))) or (select private.is_staff()));
create policy read_visible on public.size_charts for select using ((is_visible and (not is_example or (select private.show_demo()))) or (select private.is_staff()));
create policy read_all on public.tags for select using (true);
create policy read_all on public.sizes for select using (true);
create policy read_all on public.colors for select using (true);
create policy read_all on public.store_settings for select using (true);
create policy read_published on public.pages for select using (is_published or (select private.is_staff()));
create policy read_published on public.products for select using (
  (status = 'published' and (not is_demo or (select private.show_demo()))) or (select private.is_staff()));
-- Las subconsultas heredan la RLS de la tabla padre.
create policy read_with_parent on public.size_measurements for select using (exists (select 1 from public.size_charts c where c.id = size_chart_id));
create policy read_with_parent on public.product_images for select using (exists (select 1 from public.products p where p.id = product_id));
create policy read_with_parent on public.product_variants for select using (
  (is_active and exists (select 1 from public.products p where p.id = product_id)) or (select private.is_staff()));
create policy read_with_parent on public.product_collections for select using (exists (select 1 from public.products p where p.id = product_id));
create policy read_with_parent on public.product_tags for select using (exists (select 1 from public.products p where p.id = product_id));

-- Escritura de catálogo y contenido: solo administradores
do $$ declare t text; begin
  foreach t in array array['categories','collections','designs','tags','sizes','colors','size_charts','size_measurements','products',
    'product_images','coupons','pages'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy admin_insert on public.%I for insert to authenticated with check ((select private.is_admin()))', t);
    execute format('create policy admin_update on public.%I for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
    execute format('create policy admin_delete on public.%I for delete to authenticated using ((select private.is_admin()))', t);
  end loop;
end $$;
grant update on public.store_settings to authenticated;
create policy admin_update on public.store_settings for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- El stock y los contadores jamás se escriben directo: solo por funciones que registran el movimiento.
revoke insert, update on public.products, public.coupons from authenticated;
grant insert (name, slug, description, category_id, design_id, size_chart_id, price, sale_price, sale_starts_at, sale_ends_at, composition,
  care_instructions, status, is_featured, is_new, is_upcoming, is_demo, low_stock_threshold, seo_title, seo_description),
  update (name, slug, description, category_id, design_id, size_chart_id, price, sale_price, sale_starts_at, sale_ends_at, composition,
  care_instructions, status, is_featured, is_new, is_upcoming, is_demo, low_stock_threshold, seo_title, seo_description)
  on public.products to authenticated;
grant insert (code, type, value, min_subtotal, max_uses, starts_at, ends_at, is_active),
  update (code, type, value, min_subtotal, max_uses, starts_at, ends_at, is_active) on public.coupons to authenticated;
grant insert (product_id, color_id, size_id, sku, is_active), update (sku, is_active), delete on public.product_variants to authenticated;
create policy admin_insert on public.product_variants for insert to authenticated with check ((select private.is_admin()));
create policy admin_update on public.product_variants for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy admin_delete on public.product_variants for delete to authenticated using ((select private.is_admin()));

-- Lectura interna
grant select on public.roles, public.profiles, public.coupons, public.orders, public.order_items, public.order_status_history,
  public.customer_addresses, public.inventory_movements, public.newsletter_subscribers, public.withdrawal_requests to authenticated;
create policy staff_read on public.roles for select to authenticated using ((select private.is_staff()));
create policy own_or_staff_read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_staff()));
create policy admin_read on public.coupons for select to authenticated using ((select private.is_admin()));
create policy staff_read on public.orders for select to authenticated using ((select private.is_staff()));
create policy staff_read on public.order_items for select to authenticated using ((select private.is_staff()));
create policy staff_read on public.order_status_history for select to authenticated using ((select private.is_staff()));
create policy staff_read on public.customer_addresses for select to authenticated using ((select private.is_staff()));
create policy staff_read on public.inventory_movements for select to authenticated using ((select private.is_staff()));
create policy admin_read on public.newsletter_subscribers for select to authenticated using ((select private.is_admin()));
grant delete on public.newsletter_subscribers to authenticated;
create policy admin_delete on public.newsletter_subscribers for delete to authenticated using ((select private.is_admin()));
create policy staff_read on public.withdrawal_requests for select to authenticated using ((select private.is_staff()));
grant update (is_resolved) on public.withdrawal_requests to authenticated;
create policy staff_update on public.withdrawal_requests for update to authenticated using ((select private.is_staff())) with check ((select private.is_staff()));

-- Operaciones del personal: cada función vuelve a comprobar el rol
grant execute on function public.set_staff_member(uuid, text, text, boolean), public.confirm_order(uuid, text), public.cancel_order(uuid, text, boolean),
  public.advance_order(uuid, text, text), public.register_payment(uuid, boolean, text, int, timestamptz), public.update_order_details(uuid, jsonb),
  public.adjust_stock(uuid, text, int, text), public.set_product_relations(uuid, uuid[], uuid[]), public.duplicate_product(uuid),
  public.delete_demo_data(), public.admin_dashboard() to authenticated;

-- ───────── Storage ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('media', 'media', true, 4194304, array['image/jpeg','image/png','image/webp','image/avif'])
  on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy media_admin_select on storage.objects for select to authenticated using (bucket_id = 'media' and (select private.is_admin()));
create policy media_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select private.is_admin()));
create policy media_admin_update on storage.objects for update to authenticated using (bucket_id = 'media' and (select private.is_admin())) with check (bucket_id = 'media' and (select private.is_admin()));
create policy media_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and (select private.is_admin()));
