-- Ajuste de stock de varias variantes en una sola transacción: si una falla, no cambia ninguna.
create function public.adjust_stock_many(p_entries jsonb, p_mode text, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare e record;
begin
  perform private.require_staff();
  if jsonb_typeof(p_entries) is distinct from 'array' or jsonb_array_length(p_entries) not between 1 and 500 then
    raise exception 'INVALID_QUANTITY';
  end if;
  -- Orden fijo por id: evita bloqueos cruzados con confirmaciones y cancelaciones simultáneas.
  for e in select (x.value->>'variant_id')::uuid as id, (x.value->>'quantity')::int as q from jsonb_array_elements(p_entries) x order by 1 loop
    begin
      perform public.adjust_stock(e.id, p_mode, e.q, p_reason);
    exception when raise_exception then
      if sqlerrm = 'NEGATIVE_STOCK' then
        raise exception 'NEGATIVE_STOCK' using detail = (select sku from public.product_variants where id = e.id);
      end if;
      raise;
    end;
  end loop;
end $$;
revoke execute on function public.adjust_stock_many(jsonb, text, text) from public, anon;
grant execute on function public.adjust_stock_many(jsonb, text, text) to authenticated, service_role;
