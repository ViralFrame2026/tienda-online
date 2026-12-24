-- Esquema principal. Importes: pesos argentinos ENTEROS (sin centavos).
create extension if not exists unaccent with schema extensions;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create function private.set_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create domain public.slug as text check (value ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(value) <= 120);

-- ───────── Identidad ─────────
create table public.roles (
  id text primary key,
  name text not null,
  description text not null default ''
);
insert into public.roles values
  ('admin', 'Administrador', 'Acceso completo: catálogo, pedidos, stock, configuración y usuarios.'),
  ('employee', 'Empleado', 'Gestiona pedidos y stock. Catálogo en modo lectura.');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text references public.roles (id), -- null = sin acceso al panel
  full_name text not null default '',
  email text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);

-- ───────── Taxonomía ─────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  slug public.slug not null unique,
  description text not null default '',
  image_url text,
  -- manual: products.category_id. Las otras se calculan solas.
  rule text not null default 'manual' check (rule in ('manual', 'on_sale', 'new_arrivals')),
  is_visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  slug public.slug not null unique,
  description text not null default '',
  image_url text,
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.designs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  slug public.slug not null unique,
  description text not null default '',
  image_url text,
  is_visible boolean not null default true,
  is_demo boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 40),
  slug public.slug not null unique,
  created_at timestamptz not null default now()
);

create table public.sizes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 20),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.colors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 40),
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ───────── Guías de medidas ─────────
create table public.size_charts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  garment_type text not null default '',
  measurements text[] not null default '{chest_width,total_length}'
    check (cardinality(measurements) > 0 and measurements <@ array[
      'chest_width','total_length','sleeve_length','shoulder_width','waist','hip','leg_length']),
  notes text not null default '',
  is_example boolean not null default false,
  is_visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.size_measurements (
  id uuid primary key default gen_random_uuid(),
  size_chart_id uuid not null references public.size_charts (id) on delete cascade,
  size_id uuid not null references public.sizes (id) on delete cascade,
  measurement text not null check (measurement in (
    'chest_width','total_length','sleeve_length','shoulder_width','waist','hip','leg_length')),
  value_cm numeric(5,1) not null check (value_cm > 0 and value_cm < 300),
  unique (size_chart_id, size_id, measurement)
);
create index size_measurements_size_idx on public.size_measurements (size_id);

-- ───────── Productos ─────────
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  slug public.slug not null unique,
  description text not null default '' check (length(description) <= 5000),
  category_id uuid references public.categories (id) on delete set null,
  design_id uuid references public.designs (id) on delete set null,
  size_chart_id uuid references public.size_charts (id) on delete set null,
  price int not null check (price > 0 and price <= 100000000),
  sale_price int check (sale_price > 0),
  sale_starts_at timestamptz,
  sale_ends_at timestamptz,
  composition text not null default '',
  care_instructions text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_featured boolean not null default false,
  is_new boolean not null default false,
  is_upcoming boolean not null default false, -- próximo ingreso: visible, no comprable
  is_demo boolean not null default false,
  low_stock_threshold int not null default 3 check (low_stock_threshold >= 0),
  sold_count int not null default 0 check (sold_count >= 0),
  seo_title text not null default '',
  seo_description text not null default '',
  search_text text not null default '',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sale_price_lower check (sale_price is null or sale_price < price),
  constraint sale_window check (sale_starts_at is null or sale_ends_at is null or sale_ends_at > sale_starts_at)
);
create index products_status_idx on public.products (status, published_at desc);
create index products_category_idx on public.products (category_id);
create index products_design_idx on public.products (design_id);
create index products_chart_idx on public.products (size_chart_id);

create function private.normalize(t text) returns text language sql stable set search_path = '' as
$$ select lower(extensions.unaccent('extensions.unaccent', coalesce(t, ''))) $$;

create function private.products_before_write() returns trigger language plpgsql set search_path = '' as $$
begin
  new.search_text := private.normalize(concat_ws(' ', new.name, new.description,
    (select c.name from public.categories c where c.id = new.category_id),
    (select d.name from public.designs d where d.id = new.design_id)));
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
create trigger products_before_write before insert or update on public.products
  for each row execute function private.products_before_write();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_id uuid references public.colors (id) on delete set null,
  url text not null,
  storage_path text, -- null cuando la imagen es un archivo estático del sitio
  alt text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);
create index product_images_color_idx on public.product_images (color_id);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color_id uuid not null references public.colors (id) on delete restrict,
  size_id uuid not null references public.sizes (id) on delete restrict,
  sku text not null unique check (sku ~ '^[A-Z0-9][A-Z0-9._-]{1,59}$'),
  stock int not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, color_id, size_id)
);
create index product_variants_color_idx on public.product_variants (color_id);
create index product_variants_size_idx on public.product_variants (size_id);

create table public.product_collections (
  product_id uuid not null references public.products (id) on delete cascade,
  collection_id uuid not null references public.collections (id) on delete cascade,
  primary key (product_id, collection_id)
);
create index product_collections_collection_idx on public.product_collections (collection_id);

create table public.product_tags (
  product_id uuid not null references public.products (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (product_id, tag_id)
);
create index product_tags_tag_idx on public.product_tags (tag_id);

-- ───────── Cupones ─────────
create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{3,30}$'),
  type text not null check (type in ('percent', 'fixed')),
  value int not null check (value > 0),
  min_subtotal int not null default 0 check (min_subtotal >= 0),
  max_uses int check (max_uses > 0),
  used_count int not null default 0 check (used_count >= 0), -- ventas confirmadas
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint percent_range check (type <> 'percent' or value <= 100)
);

-- ───────── Pedidos ─────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  public_token uuid not null unique default gen_random_uuid(),
  idempotency_key uuid not null unique,
  status text not null default 'pending' check (status in
    ('pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled')),
  customer_name text not null default '' check (length(customer_name) <= 120),
  customer_phone text not null default '' check (length(customer_phone) <= 40),
  delivery_method text not null default '' check (length(delivery_method) <= 80),
  customer_notes text not null default '' check (length(customer_notes) <= 500),
  subtotal int not null check (subtotal >= 0),
  discount int not null default 0 check (discount >= 0),
  shipping_cost int not null default 0 check (shipping_cost >= 0),
  total int generated always as (subtotal - discount + shipping_cost) stored,
  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid')),
  payment_method text not null default '' check (length(payment_method) <= 60),
  paid_amount int check (paid_amount >= 0),
  paid_at timestamptz,
  shipping_carrier text not null default '' check (length(shipping_carrier) <= 80),
  tracking_code text not null default '' check (length(tracking_code) <= 120),
  shipped_at timestamptz,
  delivered_at timestamptz,
  admin_notes text not null default '' check (length(admin_notes) <= 4000),
  stock_deducted boolean not null default false,
  confirmed_at timestamptz,
  confirmed_by uuid references public.profiles (id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancel_reason text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint discount_le_subtotal check (discount <= subtotal),
  constraint paid_consistent check (payment_status = 'unpaid' or (paid_at is not null and paid_amount is not null)),
  constraint deducted_consistent check (not stock_deducted or status not in ('pending'))
);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_coupon_idx on public.orders (coupon_id);
create index orders_confirmed_by_idx on public.orders (confirmed_by);
create index orders_cancelled_by_idx on public.orders (cancelled_by);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  address text not null default '' check (length(address) <= 200),
  locality text not null default '' check (length(locality) <= 120),
  postal_code text not null default '' check (length(postal_code) <= 12),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  -- Foto del producto al momento del pedido
  product_name text not null,
  design_name text not null default '',
  color_name text not null,
  size_name text not null,
  sku text not null,
  image_url text,
  unit_price int not null check (unit_price > 0),
  quantity int not null check (quantity between 1 and 999),
  line_total int generated always as (unit_price * quantity) stored,
  sort_order int not null default 0
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_variant_idx on public.order_items (variant_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  event text not null default 'status' check (event in ('status', 'payment', 'edit', 'note')),
  from_status text,
  to_status text,
  note text not null default '',
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, id);
create index order_status_history_by_idx on public.order_status_history (changed_by);

create table public.inventory_movements (
  id bigint generated always as identity primary key,
  variant_id uuid references public.product_variants (id) on delete set null,
  sku text not null,
  order_id uuid references public.orders (id) on delete set null,
  type text not null check (type in ('sale', 'cancellation', 'restock', 'adjustment')),
  quantity int not null check (quantity <> 0), -- con signo
  stock_after int not null check (stock_after >= 0),
  reason text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index inventory_movements_variant_idx on public.inventory_movements (variant_id, id desc);
create index inventory_movements_order_idx on public.inventory_movements (order_id);
create index inventory_movements_by_idx on public.inventory_movements (created_by);
-- Barrera extra: un pedido descuenta y restituye cada variante una sola vez.
create unique index inventory_once_per_order on public.inventory_movements (order_id, variant_id, type)
  where order_id is not null and variant_id is not null;

-- ───────── Configuración y contenido ─────────
create table public.store_settings (
  id int primary key default 1 check (id = 1),
  brand_name text not null default 'NOMBRE DE MARCA' check (length(brand_name) between 1 and 60),
  tagline text not null default '',
  logo_url text,
  favicon_url text,
  color_accent text not null default '#B23A22' check (color_accent ~ '^#[0-9A-Fa-f]{6}$'),
  color_ink text not null default '#0B0B0C' check (color_ink ~ '^#[0-9A-Fa-f]{6}$'),
  color_paper text not null default '#FFFFFF' check (color_paper ~ '^#[0-9A-Fa-f]{6}$'),
  whatsapp_number text not null default '5491155912747' check (whatsapp_number ~ '^[1-9][0-9]{9,14}$'),
  whatsapp_float_message text not null default 'Hola! Tengo una consulta.',
  order_greeting text not null default 'Hola! Quiero realizar el siguiente pedido:',
  order_closing text not null default 'Quedo a la espera de la confirmación. ¡Gracias!',
  contact_email text not null default '',
  contact_address text not null default '',
  business_hours text not null default '',
  legal_name text not null default '',
  tax_id text not null default '',
  instagram_url text not null default '' check (instagram_url = '' or instagram_url ~ '^https://'),
  facebook_url text not null default '' check (facebook_url = '' or facebook_url ~ '^https://'),
  tiktok_url text not null default '' check (tiktok_url = '' or tiktok_url ~ '^https://'),
  youtube_url text not null default '' check (youtube_url = '' or youtube_url ~ '^https://'),
  announcement_text text not null default '',
  hero_title text not null default '',
  hero_subtitle text not null default '',
  hero_image_url text,
  hero_cta_label text not null default 'Ver catálogo',
  hero_cta_href text not null default '/productos' check (hero_cta_href ~ '^(/([^/\\]|$)|https://)'),
  benefits jsonb not null default '[]' check (jsonb_typeof(benefits) = 'array'), -- [{title, text}]
  delivery_methods text[] not null default '{"A coordinar"}',
  shipping_summary text not null default '',
  newsletter_enabled boolean not null default true,
  show_net_price boolean not null default false,
  vat_rate numeric(4,2) not null default 21 check (vat_rate >= 0 and vat_rate < 100),
  show_demo_products boolean not null default true,
  seo_title text not null default '',
  seo_description text not null default '',
  updated_at timestamptz not null default now()
);

create table public.pages (
  slug public.slug primary key,
  title text not null check (length(title) between 1 and 120),
  content text not null default '' check (length(content) <= 40000), -- Markdown
  seo_description text not null default '',
  is_published boolean not null default true,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);

-- Botón de arrepentimiento (derecho de revocación en ventas a distancia)
create table public.withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  order_code text not null default '' check (length(order_code) <= 30),
  full_name text not null check (length(full_name) between 2 and 120),
  contact text not null check (length(contact) between 5 and 160),
  message text not null default '' check (length(message) <= 1000),
  is_resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table private.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits int not null
);

do $$ declare t text; begin
  foreach t in array array['profiles','categories','collections','designs','size_charts','products',
    'product_variants','coupons','orders','customer_addresses','store_settings','pages'] loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function private.set_updated_at()', t);
  end loop;
end $$;
