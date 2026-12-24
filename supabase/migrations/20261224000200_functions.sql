-- Lógica transaccional. El navegador nunca escribe precios, stock ni estados.

-- ───────── Identidad ─────────
create function private.staff_role() returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid()) and is_active
$$;
create function private.is_staff() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.staff_role() in ('admin','employee'), false)
$$;
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.staff_role() = 'admin', false)
$$;
create function private.show_demo() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select show_demo_products from public.store_settings where id = 1), false)
$$;
create function private.require_staff() returns void language plpgsql stable set search_path = '' as $$
begin if not private.is_staff() then raise exception 'NOT_AUTHORIZED' using errcode = '42501'; end if; end $$;
create function private.require_admin() returns void language plpgsql stable set search_path = '' as $$
begin if not private.is_admin() then raise exception 'NOT_AUTHORIZED' using errcode = '42501'; end if; end $$;

-- Todo usuario nuevo nace SIN rol. No se leen metadatos editables por el usuario.
create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function public.set_staff_member(p_user_id uuid, p_role text, p_full_name text, p_is_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  perform pg_advisory_xact_lock(hashtext('staff'));
  update public.profiles set role = p_role, full_name = coalesce(p_full_name, full_name), is_active = p_is_active
    where id = p_user_id;
  if not found then raise exception 'USER_NOT_FOUND'; end if;
  if not exists (select 1 from public.profiles where role = 'admin' and is_active) then
    raise exception 'LAST_ADMIN';
  end if;
end $$;

-- ───────── Precio y carrito ─────────
create function public.effective_price(p public.products) returns int language sql stable set search_path = '' as $$
  select case when p.sale_price is not null
    and (p.sale_starts_at is null or p.sale_starts_at <= now())
    and (p.sale_ends_at is null or p.sale_ends_at > now()) then p.sale_price else p.price end
$$;

create function private.hit_rate_limit(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare h int;
begin
  insert into private.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_seconds) then now() else r.window_start end
  returning hits into h;
  if random() < 0.02 then delete from private.rate_limits where window_start < now() - interval '1 day'; end if;
  return h <= p_max;
end $$;

-- Recalcula el carrito con datos actuales. p_items: [{variant_id, quantity}]
-- issues.code: UNAVAILABLE | UPCOMING | OUT_OF_STOCK | INSUFFICIENT_STOCK | DEMO (no se mezcla con mercadería real)
create function private.price_cart(p_items jsonb, p_coupon text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  it record; v record; lines jsonb := '[]'; issues jsonb := '[]';
  subtotal bigint := 0; disc bigint := 0; c public.coupons; coupon jsonb := null; has_demo boolean := false; has_real boolean := false;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 60 then
    raise exception 'INVALID_ITEMS';
  end if;
  for it in
    select x.variant_id, sum(x.quantity)::bigint as quantity, min(x.ord) as ord
    from (select (e.value->>'variant_id')::uuid as variant_id, (e.value->>'quantity')::int as quantity, e.ordinality as ord
          from jsonb_array_elements(p_items) with ordinality e) x
    group by x.variant_id order by min(x.ord)
  loop
    if it.quantity is null or it.quantity < 1 or it.quantity > 999 then raise exception 'INVALID_QUANTITY'; end if;
    select pv.id as variant_id, pv.stock, pv.sku, pv.is_active, p.id as product_id, p.name, p.slug, p.is_upcoming, p.is_demo,
      p.price as list_price, public.effective_price(p) as unit_price, co.name as color, co.hex as color_hex, s.name as size,
      coalesce(d.name, '') as design,
      (select i.url from public.product_images i where i.product_id = p.id
        order by (i.color_id = pv.color_id) desc nulls last, i.sort_order, i.created_at limit 1) as image_url
    into v
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    join public.colors co on co.id = pv.color_id
    join public.sizes s on s.id = pv.size_id
    left join public.designs d on d.id = p.design_id
    where pv.id = it.variant_id and pv.is_active and p.status = 'published'
      and (not p.is_demo or private.show_demo());
    if not found then
      issues := issues || jsonb_build_object('variant_id', it.variant_id, 'code', 'UNAVAILABLE', 'available', 0);
      continue;
    end if;
    if v.is_upcoming then
      issues := issues || jsonb_build_object('variant_id', it.variant_id, 'code', 'UPCOMING', 'available', 0);
    elsif v.stock = 0 then
      issues := issues || jsonb_build_object('variant_id', it.variant_id, 'code', 'OUT_OF_STOCK', 'available', 0);
    elsif it.quantity > v.stock then
      issues := issues || jsonb_build_object('variant_id', it.variant_id, 'code', 'INSUFFICIENT_STOCK', 'available', v.stock);
    end if;
    has_demo := has_demo or v.is_demo;
    has_real := has_real or not v.is_demo;
    subtotal := subtotal + v.unit_price::bigint * it.quantity;
    lines := lines || jsonb_build_object('variant_id', v.variant_id, 'product_id', v.product_id, 'name', v.name, 'slug', v.slug,
      'design', v.design, 'color', v.color, 'color_hex', v.color_hex, 'size', v.size, 'sku', v.sku, 'image_url', v.image_url,
      'unit_price', v.unit_price, 'list_price', v.list_price, 'quantity', it.quantity, 'stock', v.stock,
      'line_total', v.unit_price::bigint * it.quantity, 'is_demo', v.is_demo);
  end loop;
  -- Un pedido mixto se borraría junto con la demostración y perdería una venta real.
  if has_demo and has_real then
    select issues || coalesce(jsonb_agg(jsonb_build_object('variant_id', l.value->>'variant_id', 'code', 'DEMO', 'available', 0)), '[]') into issues
      from jsonb_array_elements(lines) l where (l.value->>'is_demo')::boolean
        and not exists (select 1 from jsonb_array_elements(issues) i where i.value->>'variant_id' = l.value->>'variant_id');
  end if;
  if subtotal > 2000000000 then raise exception 'INVALID_QUANTITY'; end if;

  if coalesce(trim(p_coupon), '') <> '' then
    select * into c from public.coupons where code = upper(trim(p_coupon));
    if not found or not c.is_active or (c.starts_at is not null and c.starts_at > now())
      or (c.ends_at is not null and c.ends_at <= now()) or (c.max_uses is not null and c.used_count >= c.max_uses) then
      coupon := jsonb_build_object('code', upper(trim(p_coupon)), 'valid', false, 'reason', 'INVALID');
    elsif subtotal < c.min_subtotal then
      coupon := jsonb_build_object('code', c.code, 'valid', false, 'reason', 'MIN_SUBTOTAL', 'min_subtotal', c.min_subtotal);
    else
      disc := least(subtotal, case c.type when 'percent' then round(subtotal * c.value / 100.0)::bigint else c.value end);
      coupon := jsonb_build_object('code', c.code, 'valid', true, 'id', c.id);
    end if;
  end if;
  return jsonb_build_object('lines', lines, 'issues', issues, 'subtotal', subtotal, 'discount', disc,
    'total', subtotal - disc, 'coupon', coupon, 'has_demo', has_demo);
end $$;

create function public.quote_cart(p_items jsonb, p_coupon text default null, p_client text default 'unknown') returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  -- El límite solo aplica al probar cupones, para impedir adivinarlos por fuerza bruta.
  if coalesce(trim(p_coupon), '') <> '' and not private.hit_rate_limit('coupon:' || p_client, 40, 600) then
    return private.price_cart(p_items, null) || jsonb_build_object('coupon',
      jsonb_build_object('code', upper(trim(p_coupon)), 'valid', false, 'reason', 'RATE_LIMITED'));
  end if;
  return private.price_cart(p_items, p_coupon) #- '{coupon,id}';
end $$;

create function private.random_code(p_len int) returns text language plpgsql volatile set search_path = '' as $$
declare a constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; r text := ''; b bytea := extensions.gen_random_bytes(p_len);
begin
  for i in 0..p_len - 1 loop r := r || substr(a, (get_byte(b, i) % length(a)) + 1, 1); end loop;
  return r;
end $$;

-- ───────── Alta de pedido (solo service_role, desde el servidor) ─────────
-- p_expected_total: el total que vio el cliente. Si cambió, no se crea el pedido y se devuelve el carrito actualizado.
create function public.create_order(p_items jsonb, p_customer jsonb, p_coupon text, p_idempotency_key uuid, p_client text, p_expected_total int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; cart jsonb; new_code text;
begin
  if p_idempotency_key is null then raise exception 'IDEMPOTENCY_REQUIRED'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key::text, 0));
  select * into o from public.orders where idempotency_key = p_idempotency_key;
  if found then return jsonb_build_object('ok', true, 'code', o.code, 'token', o.public_token, 'duplicate', true); end if;

  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('ok', false, 'error', 'EMPTY_CART');
  end if;
  -- Mismo contador que quote_cart: sin esto se podrían adivinar cupones por acá.
  if coalesce(trim(p_coupon), '') <> '' and not private.hit_rate_limit('coupon:' || coalesce(p_client, 'unknown'), 40, 600) then
    return jsonb_build_object('ok', false, 'error', 'RATE_LIMITED');
  end if;
  cart := private.price_cart(p_items, p_coupon);
  if jsonb_array_length(cart->'issues') > 0 then
    return jsonb_build_object('ok', false, 'error', 'CART_CHANGED', 'cart', cart #- '{coupon,id}');
  end if;
  if coalesce(trim(p_coupon), '') <> '' and not coalesce((cart->'coupon'->>'valid')::boolean, false) then
    return jsonb_build_object('ok', false, 'error', 'COUPON_INVALID', 'cart', cart);
  end if;
  if p_expected_total is not null and p_expected_total <> (cart->>'total')::bigint then
    return jsonb_build_object('ok', false, 'error', 'PRICE_CHANGED', 'cart', cart #- '{coupon,id}');
  end if;
  if not private.hit_rate_limit('order:' || coalesce(p_client, 'unknown'), 15, 3600) then
    return jsonb_build_object('ok', false, 'error', 'RATE_LIMITED');
  end if;

  loop
    new_code := 'P' || private.random_code(7);
    exit when not exists (select 1 from public.orders where code = new_code);
  end loop;
  insert into public.orders (code, idempotency_key, customer_name, customer_phone, delivery_method, customer_notes,
      subtotal, discount, coupon_id, coupon_code, is_demo)
    values (new_code, p_idempotency_key, coalesce(trim(p_customer->>'name'), ''), coalesce(trim(p_customer->>'phone'), ''),
      coalesce(trim(p_customer->>'delivery_method'), ''), coalesce(trim(p_customer->>'notes'), ''),
      (cart->>'subtotal')::int, (cart->>'discount')::int, (cart->'coupon'->>'id')::uuid, cart->'coupon'->>'code',
      (cart->>'has_demo')::boolean)
    returning * into o;
  insert into public.customer_addresses (order_id, address, locality, postal_code) values (o.id,
    coalesce(trim(p_customer->>'address'), ''), coalesce(trim(p_customer->>'locality'), ''), coalesce(trim(p_customer->>'postal_code'), ''));
  insert into public.order_items (order_id, product_id, variant_id, product_name, design_name, color_name, size_name, sku,
      image_url, unit_price, quantity, sort_order)
    select o.id, (l.value->>'product_id')::uuid, (l.value->>'variant_id')::uuid,
      (l.value->>'name') || case when (l.value->>'is_demo')::boolean then ' [DEMO]' else '' end,
      l.value->>'design', l.value->>'color', l.value->>'size', l.value->>'sku', l.value->>'image_url',
      (l.value->>'unit_price')::int, (l.value->>'quantity')::int, l.ordinality
    from jsonb_array_elements(cart->'lines') with ordinality l;
  insert into public.order_status_history (order_id, to_status, note) values (o.id, 'pending', 'Pedido creado desde la tienda');
  return jsonb_build_object('ok', true, 'code', o.code, 'token', o.public_token, 'duplicate', false);
end $$;

-- Resumen para quien tiene el enlace privado del pedido (service_role)
create function public.get_order_by_token(p_token uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('code', o.code, 'status', o.status, 'created_at', o.created_at, 'customer_name', o.customer_name,
    'delivery_method', o.delivery_method, 'customer_notes', o.customer_notes, 'subtotal', o.subtotal, 'discount', o.discount,
    'coupon_code', o.coupon_code, 'shipping_cost', o.shipping_cost, 'total', o.total,
    'address', a.address, 'locality', a.locality, 'postal_code', a.postal_code,
    'items', (select jsonb_agg(jsonb_build_object('product_name', i.product_name, 'design_name', i.design_name, 'color_name', i.color_name,
        'size_name', i.size_name, 'sku', i.sku, 'image_url', i.image_url, 'unit_price', i.unit_price, 'quantity', i.quantity,
        'line_total', i.line_total) order by i.sort_order) from public.order_items i where i.order_id = o.id))
  from public.orders o left join public.customer_addresses a on a.order_id = o.id where o.public_token = p_token
$$;

-- ───────── Ciclo de vida del pedido (personal) ─────────
create function public.confirm_order(p_order_id uuid, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders; r record; s int; detail text := '';
begin
  perform private.require_staff();
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status <> 'pending' or o.stock_deducted then raise exception 'ORDER_NOT_PENDING'; end if;
  if exists (select 1 from public.order_items where order_id = o.id and variant_id is null) then
    raise exception 'VARIANT_DELETED';
  end if;
  -- Bloqueo en orden fijo: evita deadlocks entre confirmaciones simultáneas.
  perform 1 from public.product_variants where id in (select variant_id from public.order_items where order_id = o.id)
    order by id for update;
  for r in select i.variant_id, i.sku, sum(i.quantity)::int as q, v.stock from public.order_items i
      join public.product_variants v on v.id = i.variant_id where i.order_id = o.id
      group by i.variant_id, i.sku, v.stock having v.stock < sum(i.quantity) loop
    detail := detail || format('%s (pedido %s, stock %s) ', r.sku, r.q, r.stock);
  end loop;
  if detail <> '' then raise exception 'INSUFFICIENT_STOCK' using detail = trim(detail); end if;
  for r in select variant_id, sum(quantity)::int as q from public.order_items where order_id = o.id group by variant_id loop
    update public.product_variants set stock = stock - r.q where id = r.variant_id returning stock into s;
    insert into public.inventory_movements (variant_id, sku, order_id, type, quantity, stock_after, reason, created_by)
      select r.variant_id, sku, o.id, 'sale', -r.q, s, 'Venta #' || o.code, auth.uid() from public.product_variants where id = r.variant_id;
  end loop;
  update public.products p set sold_count = p.sold_count + x.q
    from (select product_id, sum(quantity)::int as q from public.order_items where order_id = o.id group by product_id) x where p.id = x.product_id;
  if o.coupon_id is not null then
    -- El máximo se controla al confirmar: varios pedidos pendientes pueden traer el mismo cupón.
    update public.coupons set used_count = used_count + 1 where id = o.coupon_id and (max_uses is null or used_count < max_uses);
    if not found and exists (select 1 from public.coupons where id = o.coupon_id) then raise exception 'COUPON_EXHAUSTED'; end if;
  end if;
  update public.orders set status = 'confirmed', stock_deducted = true, confirmed_at = now(), confirmed_by = auth.uid() where id = o.id;
  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (o.id, o.status, 'confirmed', coalesce(p_note, ''), auth.uid());
end $$;

create function public.cancel_order(p_order_id uuid, p_reason text, p_restore_stock boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders; r record; s int; restored boolean := false;
begin
  perform private.require_staff();
  if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'REASON_REQUIRED'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.status = 'cancelled' then raise exception 'ORDER_ALREADY_CANCELLED'; end if;
  if o.stock_deducted then
    if p_restore_stock then
      perform 1 from public.product_variants where id in (select variant_id from public.order_items where order_id = o.id)
        order by id for update;
      for r in select variant_id, sum(quantity)::int as q from public.order_items
          where order_id = o.id and variant_id is not null group by variant_id loop
        update public.product_variants set stock = stock + r.q where id = r.variant_id returning stock into s;
        insert into public.inventory_movements (variant_id, sku, order_id, type, quantity, stock_after, reason, created_by)
          select r.variant_id, sku, o.id, 'cancellation', r.q, s, trim(p_reason), auth.uid() from public.product_variants where id = r.variant_id;
      end loop;
      restored := true;
    end if;
    update public.products p set sold_count = greatest(p.sold_count - x.q, 0)
      from (select product_id, sum(quantity)::int as q from public.order_items where order_id = o.id group by product_id) x where p.id = x.product_id;
    if o.coupon_id is not null then update public.coupons set used_count = greatest(used_count - 1, 0) where id = o.coupon_id; end if;
  end if;
  update public.orders set status = 'cancelled', stock_deducted = stock_deducted and not restored,
    cancelled_at = now(), cancelled_by = auth.uid(), cancel_reason = trim(p_reason) where id = o.id;
  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by) values (o.id, o.status, 'cancelled',
    trim(p_reason) || case when restored then ' · Stock restituido' when o.stock_deducted then ' · Stock NO restituido' else '' end, auth.uid());
end $$;

create function public.advance_order(p_order_id uuid, p_status text, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders; flow constant text[] := '{confirmed,preparing,ready,shipped,delivered}'; a int; b int;
begin
  perform private.require_staff();
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  a := array_position(flow, o.status); b := array_position(flow, p_status);
  -- Hacia adelante libremente, o un paso atrás para corregir un error.
  if a is null or b is null or a = b or b < a - 1 then raise exception 'INVALID_TRANSITION'; end if;
  update public.orders set status = p_status,
    shipped_at = case when p_status = 'shipped' then now() when b < 4 then null else shipped_at end,
    delivered_at = case when p_status = 'delivered' then now() else null end where id = o.id;
  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
    values (o.id, o.status, p_status, coalesce(p_note, ''), auth.uid());
end $$;

create function public.register_payment(p_order_id uuid, p_paid boolean, p_method text, p_amount int, p_paid_at timestamptz default now())
returns void language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  perform private.require_staff();
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if p_paid then
    if o.status in ('pending', 'cancelled') then raise exception 'ORDER_NOT_CONFIRMED'; end if;
    if p_amount is null or p_amount <= 0 or trim(coalesce(p_method, '')) = '' then raise exception 'INVALID_PAYMENT'; end if;
    update public.orders set payment_status = 'paid', payment_method = trim(p_method), paid_amount = p_amount,
      paid_at = coalesce(p_paid_at, now()) where id = o.id;
  else
    update public.orders set payment_status = 'unpaid', payment_method = '', paid_amount = null, paid_at = null where id = o.id;
  end if;
  insert into public.order_status_history (order_id, event, note, changed_by) values (o.id, 'payment',
    case when p_paid then format('Pago recibido: $%s (%s)', replace(to_char(p_amount, 'FM999,999,999,999'), ',', '.'), trim(p_method)) else 'Pago anulado' end, auth.uid());
end $$;

-- Datos administrativos. No toca artículos, precios ni estado. Claves ausentes no se modifican.
create function public.update_order_details(p_order_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare changed text;
begin
  perform private.require_staff();
  select string_agg(l.label, ', ' order by l.n) into changed
    from (values (1, 'customer_name', 'nombre'), (2, 'customer_phone', 'teléfono'), (3, 'address', 'dirección'), (4, 'locality', 'localidad'),
      (5, 'postal_code', 'código postal'), (6, 'delivery_method', 'entrega'), (7, 'shipping_cost', 'costo de envío'),
      (8, 'shipping_carrier', 'transporte'), (9, 'tracking_code', 'seguimiento'), (10, 'admin_notes', 'notas')) l(n, k, label)
    left join public.orders o on o.id = p_order_id left join public.customer_addresses a on a.order_id = p_order_id
    where p ? l.k and p->>l.k is distinct from coalesce(to_jsonb(o)->>l.k, to_jsonb(a)->>l.k, '');
  update public.orders set
    customer_name = coalesce(p->>'customer_name', customer_name), customer_phone = coalesce(p->>'customer_phone', customer_phone),
    delivery_method = coalesce(p->>'delivery_method', delivery_method), shipping_cost = coalesce((p->>'shipping_cost')::int, shipping_cost),
    shipping_carrier = coalesce(p->>'shipping_carrier', shipping_carrier), tracking_code = coalesce(p->>'tracking_code', tracking_code),
    admin_notes = coalesce(p->>'admin_notes', admin_notes)
    where id = p_order_id;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  insert into public.customer_addresses as a (order_id, address, locality, postal_code)
    values (p_order_id, coalesce(p->>'address', ''), coalesce(p->>'locality', ''), coalesce(p->>'postal_code', ''))
    on conflict (order_id) do update set address = coalesce(p->>'address', a.address),
      locality = coalesce(p->>'locality', a.locality), postal_code = coalesce(p->>'postal_code', a.postal_code);
  if changed is not null then
    insert into public.order_status_history (order_id, event, note, changed_by) values (p_order_id, 'edit', 'Se actualizó: ' || changed, auth.uid());
  end if;
end $$;

-- ───────── Inventario ─────────
-- p_mode: 'set' fija el stock contado; 'add' suma (o resta) unidades.
create function public.adjust_stock(p_variant_id uuid, p_mode text, p_quantity int, p_reason text) returns int
language plpgsql security definer set search_path = '' as $$
declare v public.product_variants; target int;
begin
  perform private.require_staff();
  if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'REASON_REQUIRED'; end if;
  if p_mode not in ('set', 'add') or p_quantity is null or abs(p_quantity) > 1000000 then raise exception 'INVALID_QUANTITY'; end if;
  select * into v from public.product_variants where id = p_variant_id for update;
  if not found then raise exception 'VARIANT_NOT_FOUND'; end if;
  target := case p_mode when 'set' then p_quantity else v.stock + p_quantity end;
  if target < 0 then raise exception 'NEGATIVE_STOCK'; end if;
  if target = v.stock then return target; end if;
  update public.product_variants set stock = target where id = v.id;
  insert into public.inventory_movements (variant_id, sku, type, quantity, stock_after, reason, created_by)
    values (v.id, v.sku, case when p_mode = 'add' and p_quantity > 0 then 'restock' else 'adjustment' end,
      target - v.stock, target, trim(p_reason), auth.uid());
  return target;
end $$;

-- No borrar variantes comprometidas en pedidos en curso.
create function private.protect_variant_delete() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.order_items i join public.orders o on o.id = i.order_id
      where i.variant_id = old.id and o.status not in ('delivered', 'cancelled')) then
    raise exception 'VARIANT_IN_USE';
  end if;
  return old;
end $$;
create trigger protect_variant_delete before delete on public.product_variants
  for each row execute function private.protect_variant_delete();

-- ───────── Catálogo (admin) ─────────
create function public.set_product_relations(p_product_id uuid, p_collection_ids uuid[], p_tag_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  delete from public.product_collections where product_id = p_product_id and collection_id <> all (coalesce(p_collection_ids, '{}'));
  insert into public.product_collections select p_product_id, unnest(p_collection_ids) on conflict do nothing;
  delete from public.product_tags where product_id = p_product_id and tag_id <> all (coalesce(p_tag_ids, '{}'));
  insert into public.product_tags select p_product_id, unnest(p_tag_ids) on conflict do nothing;
end $$;

create function public.duplicate_product(p_product_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare src public.products; new_id uuid := gen_random_uuid(); sfx text := lower(private.random_code(4));
begin
  perform private.require_admin();
  select * into src from public.products where id = p_product_id;
  if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;
  insert into public.products (id, name, slug, description, category_id, design_id, size_chart_id, price, sale_price, sale_starts_at,
      sale_ends_at, composition, care_instructions, is_new, is_upcoming, is_demo, low_stock_threshold, seo_title, seo_description)
    values (new_id, left(src.name, 110) || ' (copia)', left(src.slug, 105) || '-copia-' || sfx, src.description, src.category_id, src.design_id,
      src.size_chart_id, src.price, src.sale_price, src.sale_starts_at, src.sale_ends_at, src.composition, src.care_instructions,
      src.is_new, src.is_upcoming, src.is_demo, src.low_stock_threshold, src.seo_title, src.seo_description);
  -- storage_path queda null: la copia comparte el archivo y borrarla no debe eliminarlo.
  insert into public.product_images (product_id, color_id, url, alt, sort_order)
    select new_id, color_id, url, alt, sort_order from public.product_images where product_id = src.id;
  insert into public.product_variants (product_id, color_id, size_id, sku, is_active)
    select new_id, color_id, size_id, left(sku, 54) || '-' || upper(sfx), is_active from public.product_variants where product_id = src.id;
  insert into public.product_collections select new_id, collection_id from public.product_collections where product_id = src.id;
  insert into public.product_tags select new_id, tag_id from public.product_tags where product_id = src.id;
  return new_id;
end $$;

create function public.delete_demo_data() returns jsonb language plpgsql security definer set search_path = '' as $$
declare np int; no int;
begin
  perform private.require_admin();
  delete from public.orders where is_demo; get diagnostics no = row_count;
  delete from public.inventory_movements where variant_id in
    (select v.id from public.product_variants v join public.products p on p.id = v.product_id where p.is_demo);
  delete from public.products where is_demo; get diagnostics np = row_count;
  delete from public.collections where is_demo;
  delete from public.designs where is_demo;
  delete from public.size_charts where is_example;
  return jsonb_build_object('products', np, 'orders', no);
end $$;

-- ───────── Formularios públicos (service_role) ─────────
-- Freno a la prueba de contraseñas por visitante. No bloquea la cuenta: nadie puede dejar afuera al dueño.
create function public.allow_login(p_client text) returns boolean
language sql security definer set search_path = '' as $$ select private.hit_rate_limit('login:' || p_client, 10, 900) $$;

create function public.subscribe_newsletter(p_email text, p_client text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not private.hit_rate_limit('newsletter:' || p_client, 5, 3600) then return 'RATE_LIMITED'; end if;
  insert into public.newsletter_subscribers (email) values (lower(trim(p_email))) on conflict do nothing;
  return 'OK';
end $$;

create function public.request_withdrawal(p_order_code text, p_name text, p_contact text, p_message text, p_client text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c text := 'A' || private.random_code(7);
begin
  if not private.hit_rate_limit('withdrawal:' || p_client, 5, 3600) then return jsonb_build_object('ok', false, 'error', 'RATE_LIMITED'); end if;
  insert into public.withdrawal_requests (code, order_code, full_name, contact, message)
    values (c, upper(ltrim(trim(coalesce(p_order_code, '')), '#')), trim(p_name), trim(p_contact), trim(coalesce(p_message, '')));
  return jsonb_build_object('ok', true, 'code', c);
end $$;

-- ───────── Panel ─────────
create function public.admin_dashboard() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_staff();
  return jsonb_build_object(
    'orders_by_status', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from public.orders group by status) x),
    'confirmed_sales_count', (select count(*) from public.orders where not is_demo and status not in ('pending', 'cancelled')),
    'confirmed_sales_total', (select coalesce(sum(total), 0) from public.orders where not is_demo and status not in ('pending', 'cancelled')),
    'revenue_registered', (select coalesce(sum(paid_amount), 0) from public.orders where not is_demo and payment_status = 'paid' and status <> 'cancelled'),
    'products_published', (select count(*) from public.products where status = 'published'),
    'products_out_of_stock', (select count(*) from public.products p where p.status = 'published' and not p.is_upcoming
      and not exists (select 1 from public.product_variants v where v.product_id = p.id and v.is_active and v.stock > 0)),
    'low_stock', (select coalesce(jsonb_agg(x), '[]') from (select v.id as variant_id, v.sku, v.stock, p.id as product_id, p.name as product,
        c.name as color, s.name as size from public.product_variants v join public.products p on p.id = v.product_id
        join public.colors c on c.id = v.color_id join public.sizes s on s.id = v.size_id
        where p.status = 'published' and v.is_active and not p.is_upcoming and v.stock <= p.low_stock_threshold
        order by v.stock, p.name, s.sort_order limit 12) x),
    'low_stock_count', (select count(*) from public.product_variants v join public.products p on p.id = v.product_id
        where p.status = 'published' and v.is_active and not p.is_upcoming and v.stock <= p.low_stock_threshold),
    'recent_orders', (select coalesce(jsonb_agg(x), '[]') from (select id, code, status, payment_status, customer_name, total, created_at, is_demo
        from public.orders order by created_at desc limit 8) x),
    'top_products', (select coalesce(jsonb_agg(x), '[]') from (select id, name, sold_count from public.products
        where sold_count > 0 and not is_demo order by sold_count desc, name limit 6) x),
    'sales_by_day', (select coalesce(jsonb_agg(x order by x.day), '[]') from (select d::date as day, coalesce(sum(o.total), 0) as total, count(o.id) as orders
        from generate_series((now() at time zone 'America/Argentina/Buenos_Aires')::date - 29, (now() at time zone 'America/Argentina/Buenos_Aires')::date, interval '1 day') d
        left join public.orders o on (o.confirmed_at at time zone 'America/Argentina/Buenos_Aires')::date = d::date and o.status <> 'cancelled' and not o.is_demo
        group by d) x),
    'has_demo', exists (select 1 from public.products where is_demo));
end $$;
