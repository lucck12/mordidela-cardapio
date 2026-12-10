-- =============================================================================
-- Mordidela Burger & Grill — sistema de pedidos + painel administrativo
--
-- Rode este arquivo UMA VEZ no Supabase (SQL Editor > New query > colar > Run).
-- Depois rode `seed.sql` para importar o cardápio e as configurações atuais.
--
-- Segurança:
--   * Todas as tabelas têm RLS (Row Level Security) ligado.
--   * Visitante (anon) só LÊ o cardápio ativo e as configurações públicas da loja.
--   * Visitante só cria pedido pela função `place_order`, que recalcula todos os
--     preços no servidor (o valor enviado pelo navegador é ignorado).
--   * Pedidos, clientes e relatórios só são visíveis para usuários cadastrados
--     na tabela `admins`.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type public.order_status as enum (
  'novo', 'confirmado', 'em_preparo', 'pronto', 'em_entrega', 'concluido', 'cancelado'
);
create type public.fulfillment_type as enum ('entrega', 'retirada');

-- ---------------------------------------------------------------------------
-- Utilitário: updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Administradores
-- ---------------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  name       text,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- Usado no SQL Editor para promover um usuário já criado em Authentication > Users.
create or replace function public.make_admin(p_email text, p_name text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'Usuário % não encontrado. Crie-o antes em Authentication > Users.', p_email;
  end if;
  insert into public.admins (user_id, email, name) values (v_id, lower(trim(p_email)), p_name)
  on conflict (user_id) do update set email = excluded.email, name = coalesce(excluded.name, public.admins.name);
end $$;

-- ---------------------------------------------------------------------------
-- Configurações da loja (linha única, id = 1)
-- ---------------------------------------------------------------------------
create table public.store_settings (
  id                 smallint primary key default 1 check (id = 1),
  name               text not null default 'Mordidela',
  complement         text not null default 'Burger & Grill',
  whatsapp_number    text not null default '' check (whatsapp_number ~ '^[0-9]{0,15}$'),
  whatsapp_display   text not null default '',
  phone_display      text not null default '',
  instagram_handle   text not null default '',
  instagram_url      text not null default '',
  address_street     text not null default '',
  address_district   text not null default '',
  address_city       text not null default '',
  address_state      text not null default '',
  address_postal_code text,
  timezone           text not null default 'America/Sao_Paulo',
  -- [{ "day": 0-6 (0 = domingo), "open": "HH:MM" | null, "close": "HH:MM" | null }]
  -- Fechamento depois da meia-noite: "24:30", "25:00"…
  hours              jsonb not null default '[]'::jsonb,
  -- auto = segue o horário; open = aberta agora (forçado); closed = fechada agora (forçado)
  open_mode          text not null default 'auto' check (open_mode in ('auto', 'open', 'closed')),
  closed_message     text not null default '',
  -- false = impede pedidos com a loja fechada
  accept_orders_when_closed boolean not null default false,
  prep_time_min      integer check (prep_time_min is null or prep_time_min between 1 and 600),
  prep_time_max      integer check (prep_time_max is null or prep_time_max between 1 and 600),
  delivery_enabled   boolean not null default true,
  pickup_enabled     boolean not null default true,
  delivery_regions   text[] not null default '{}',
  delivery_fee       numeric(10, 2) check (delivery_fee is null or delivery_fee >= 0),
  min_order          numeric(10, 2) check (min_order is null or min_order >= 0),
  -- [{ "id": "pix", "name": "Pix", "acceptsChange": false, "provisional": false }]
  payment_methods    jsonb not null default '[]'::jsonb,
  -- Pedido "atrasado" no painel: minutos sem chegar a "pronto"
  late_after_minutes integer not null default 30 check (late_after_minutes between 5 and 600),
  updated_at         timestamptz not null default now(),
  constraint delivery_or_pickup check (delivery_enabled or pickup_enabled),
  constraint prep_range check (prep_time_min is null or prep_time_max is null or prep_time_min <= prep_time_max)
);
create trigger store_settings_touch before update on public.store_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Cardápio
-- ---------------------------------------------------------------------------
create table public.categories (
  id         text primary key default replace(gen_random_uuid()::text, '-', ''),
  name       text not null check (length(trim(name)) between 1 and 60),
  tagline    text,
  sort       integer not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger categories_touch before update on public.categories
  for each row execute function public.touch_updated_at();

create table public.products (
  id              text primary key default replace(gen_random_uuid()::text, '-', ''),
  category_id     text not null references public.categories (id) on update cascade on delete restrict,
  name            text not null check (length(trim(name)) between 1 and 120),
  description     text not null default '',
  ingredients     text[] not null default '{}',
  price           numeric(10, 2) not null check (price >= 0),
  price_from      boolean not null default false,
  original_price  numeric(10, 2) check (original_price is null or original_price >= 0),
  serves          integer check (serves is null or serves between 1 and 50),
  image_url       text,
  image_alt       text,
  featured        boolean not null default false,
  -- active = false: some do cardápio (desativado)
  active          boolean not null default true,
  -- available = false: aparece como "indisponível" e não pode ser comprado
  available       boolean not null default true,
  is_combo        boolean not null default false,
  combo_items     text[] not null default '{}',
  promo_conditions text,
  removable_ingredients text[] not null default '{}',
  provisional     boolean not null default false,
  sort            integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index products_category_idx on public.products (category_id, sort);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- Grupos de adicionais/opções, reutilizáveis em vários produtos
create table public.option_groups (
  id         text primary key default replace(gen_random_uuid()::text, '-', ''),
  name       text not null check (length(trim(name)) between 1 and 60),
  type       text not null default 'multiple' check (type in ('single', 'multiple')),
  required   boolean not null default false,
  max_select integer check (max_select is null or max_select between 1 and 30),
  sort       integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger option_groups_touch before update on public.option_groups
  for each row execute function public.touch_updated_at();

create table public.options (
  id        text primary key default replace(gen_random_uuid()::text, '-', ''),
  group_id  text not null references public.option_groups (id) on delete cascade,
  name      text not null check (length(trim(name)) between 1 and 60),
  price     numeric(10, 2) not null default 0 check (price >= 0),
  available boolean not null default true,
  sort      integer not null default 0
);
create index options_group_idx on public.options (group_id, sort);

create table public.product_option_groups (
  product_id text not null references public.products (id) on delete cascade on update cascade,
  group_id   text not null references public.option_groups (id) on delete cascade,
  sort       integer not null default 0,
  primary key (product_id, group_id)
);
create index product_option_groups_group_idx on public.product_option_groups (group_id);

-- ---------------------------------------------------------------------------
-- Clientes e pedidos
-- ---------------------------------------------------------------------------
create table public.customers (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  phone         text not null unique check (phone ~ '^[0-9]{10,11}$'),
  orders_count  integer not null default 0,
  last_order_at timestamptz,
  created_at    timestamptz not null default now()
);

create table public.orders (
  id                   uuid primary key default gen_random_uuid(),
  number               bigint generated always as identity (start with 1001) unique,
  tracking_token       uuid not null default gen_random_uuid() unique,
  client_request_id    uuid unique, -- evita pedido duplicado em duplo clique / reenvio
  customer_id          uuid references public.customers (id) on delete set null,
  customer_name        text not null,
  customer_phone       text,
  fulfillment          public.fulfillment_type not null,
  -- { street, number, district, complement, reference }
  address              jsonb,
  payment_method_id    text,
  payment_method_name  text,
  change_for           numeric(10, 2),
  notes                text,
  subtotal             numeric(10, 2) not null check (subtotal >= 0),
  delivery_fee         numeric(10, 2),
  delivery_fee_pending boolean not null default false,
  total                numeric(10, 2) not null check (total >= 0),
  has_price_from       boolean not null default false,
  status               public.order_status not null default 'novo',
  cancel_reason        text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  confirmed_at         timestamptz,
  preparing_at         timestamptz,
  ready_at             timestamptz,
  dispatched_at        timestamptz,
  completed_at         timestamptz,
  cancelled_at         timestamptz
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status) where status not in ('concluido', 'cancelado');
create index orders_customer_idx on public.orders (customer_id);
create index orders_phone_recent_idx on public.orders (customer_phone, created_at desc);

create table public.order_items (
  id            bigint generated always as identity primary key,
  order_id      uuid not null references public.orders (id) on delete cascade,
  product_id    text references public.products (id) on delete set null on update cascade,
  product_name  text not null,
  category_id   text,
  category_name text,
  unit_price    numeric(10, 2) not null,
  qty           integer not null check (qty between 1 and 99),
  total         numeric(10, 2) not null,
  price_from    boolean not null default false,
  -- [{ "group": "Adicionais", "name": "Bacon", "price": 5 }]
  options       jsonb not null default '[]'::jsonb,
  removed       text[] not null default '{}',
  notes         text
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_status_history (
  id              bigint generated always as identity primary key,
  order_id        uuid not null references public.orders (id) on delete cascade,
  from_status     public.order_status,
  to_status       public.order_status not null,
  changed_by      uuid references auth.users (id) on delete set null,
  changed_by_name text,
  note            text,
  created_at      timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

-- ---------------------------------------------------------------------------
-- Regras de status
-- Avançar: qualquer etapa à frente (a etapa "Saiu para entrega" só vale para entrega).
-- Voltar: só uma etapa (para corrigir um clique errado).
-- Cancelar: de qualquer etapa que não seja concluído. Cancelado é final.
-- ---------------------------------------------------------------------------
create or replace function public.status_rank(s public.order_status) returns integer
language sql immutable set search_path = '' as $$
  select case s
    when 'novo' then 0 when 'confirmado' then 1 when 'em_preparo' then 2
    when 'pronto' then 3 when 'em_entrega' then 4 when 'concluido' then 5 else -1 end
$$;

create or replace function public.orders_before_update() returns trigger
language plpgsql set search_path = '' as $$
declare
  r_old integer := public.status_rank(old.status);
  r_new integer := public.status_rank(new.status);
  prev  public.order_status;
begin
  new.updated_at := now();
  if new.status is not distinct from old.status then
    return new;
  end if;

  if old.status = 'cancelado' then
    raise exception 'Este pedido foi cancelado e não pode mudar de etapa.' using hint = 'STATUS_FINAL';
  end if;

  if new.status = 'cancelado' then
    if old.status = 'concluido' then
      raise exception 'Pedido concluído não pode ser cancelado.' using hint = 'STATUS_INVALIDO';
    end if;
    new.cancelled_at := now();
    return new;
  end if;

  if new.status = 'em_entrega' and old.fulfillment = 'retirada' then
    raise exception 'Pedido para retirada não passa pela etapa "Saiu para entrega".' using hint = 'STATUS_INVALIDO';
  end if;

  if r_new < r_old then
    -- volta de uma etapa (pulando "em_entrega" em retirada)
    prev := case old.status
      when 'confirmado' then 'novo'
      when 'em_preparo' then 'confirmado'
      when 'pronto' then 'em_preparo'
      when 'em_entrega' then 'pronto'
      when 'concluido' then case when old.fulfillment = 'entrega' then 'em_entrega' else 'pronto' end
    end::public.order_status;
    if new.status <> prev then
      raise exception 'Só é possível voltar uma etapa por vez.' using hint = 'STATUS_INVALIDO';
    end if;
  end if;

  -- carimbos de horário da etapa (preenche as etapas puladas também)
  if r_new >= 1 and new.confirmed_at is null then new.confirmed_at := now(); end if;
  if r_new >= 2 and new.preparing_at is null then new.preparing_at := now(); end if;
  if r_new >= 3 and new.ready_at is null then new.ready_at := now(); end if;
  if new.status = 'em_entrega' and new.dispatched_at is null then new.dispatched_at := now(); end if;
  if r_new >= 5 and new.completed_at is null then new.completed_at := now(); end if;
  if r_new < 5 then new.completed_at := null; end if;
  return new;
end $$;
create trigger orders_before_update before update on public.orders
  for each row execute function public.orders_before_update();

create or replace function public.orders_log_status() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, from_status, to_status, note)
    values (new.id, null, new.status, 'Pedido recebido pelo cardápio online');
  elsif new.status is distinct from old.status then
    select coalesce(a.name, a.email) into v_name from public.admins a where a.user_id = auth.uid();
    insert into public.order_status_history (order_id, from_status, to_status, changed_by, changed_by_name, note)
    values (new.id, old.status, new.status, auth.uid(), v_name,
            case when new.status = 'cancelado' then new.cancel_reason end);
  end if;
  return null;
end $$;
create trigger orders_log_status after insert or update of status on public.orders
  for each row execute function public.orders_log_status();

-- ---------------------------------------------------------------------------
-- Loja aberta?
-- ---------------------------------------------------------------------------
create or replace function public.minutes_of(hhmm text) returns integer
language sql immutable set search_path = '' as $$
  select split_part(hhmm, ':', 1)::integer * 60 + split_part(hhmm, ':', 2)::integer
$$;

create or replace function public.store_is_open(p_at timestamptz default now()) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.store_settings;
  local_ts timestamp;
  dow integer;
  mins integer;
  h jsonb;
begin
  select * into s from public.store_settings where id = 1;
  if s is null then return false; end if;
  if s.open_mode = 'open' then return true; end if;
  if s.open_mode = 'closed' then return false; end if;

  local_ts := p_at at time zone s.timezone;
  dow := extract(dow from local_ts)::integer;
  mins := extract(hour from local_ts)::integer * 60 + extract(minute from local_ts)::integer;

  for h in select * from jsonb_array_elements(s.hours) loop
    continue when h ->> 'open' is null or h ->> 'close' is null;
    -- turno de hoje
    if (h ->> 'day')::integer = dow
       and mins >= public.minutes_of(h ->> 'open')
       and mins < public.minutes_of(h ->> 'close') then
      return true;
    end if;
    -- turno de ontem que passa da meia-noite
    if (h ->> 'day')::integer = (dow + 6) % 7
       and public.minutes_of(h ->> 'close') > 1440
       and mins < public.minutes_of(h ->> 'close') - 1440 then
      return true;
    end if;
  end loop;
  return false;
end $$;

-- ---------------------------------------------------------------------------
-- Criar pedido (chamado pelo cardápio público)
-- ---------------------------------------------------------------------------
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s            public.store_settings;
  v_req        uuid;
  v_existing   public.orders;
  v_name       text := trim(coalesce(p #>> '{customer,name}', ''));
  v_phone      text := regexp_replace(coalesce(p #>> '{customer,phone}', ''), '\D', '', 'g');
  v_ful        public.fulfillment_type;
  v_addr       jsonb;
  v_pay_id     text := nullif(trim(coalesce(p ->> 'payment_method_id', '')), '');
  v_pay        jsonb;
  v_change     numeric;
  v_notes      text := nullif(left(trim(coalesce(p ->> 'notes', '')), 300), '');
  v_items      jsonb := coalesce(p -> 'items', '[]'::jsonb);
  it           jsonb;
  prod         record;
  grp          record;
  opt          record;
  v_sel        jsonb;
  v_ids        text[];
  v_opts       jsonb;
  v_unit       numeric;
  v_qty        integer;
  v_removed    text[];
  v_lines      jsonb := '[]'::jsonb;
  v_subtotal   numeric := 0;
  v_fee        numeric;
  v_fee_pending boolean := false;
  v_total      numeric;
  v_price_from boolean := false;
  v_customer   uuid;
  v_order      public.orders;
  line         jsonb;
begin
  -- idempotência: o mesmo envio não cria dois pedidos
  begin
    v_req := nullif(p ->> 'client_request_id', '')::uuid;
  exception when others then
    v_req := null;
  end;
  if v_req is not null then
    select * into v_existing from public.orders where client_request_id = v_req;
    if found then
      return jsonb_build_object('id', v_existing.id, 'number', v_existing.number,
        'tracking_token', v_existing.tracking_token, 'total', v_existing.total,
        'subtotal', v_existing.subtotal, 'delivery_fee', v_existing.delivery_fee,
        'delivery_fee_pending', v_existing.delivery_fee_pending, 'status', v_existing.status);
    end if;
  end if;

  select * into s from public.store_settings where id = 1;
  if s is null then
    raise exception 'A loja ainda não foi configurada.' using hint = 'SEM_CONFIGURACAO';
  end if;

  if not s.accept_orders_when_closed and not public.store_is_open() then
    raise exception 'A Mordidela está fechada agora. Os pedidos voltam a ser aceitos no horário de funcionamento.'
      using hint = 'LOJA_FECHADA';
  end if;

  -- cliente
  if length(v_name) < 2 or length(v_name) > 80 then
    raise exception 'Informe seu nome.' using hint = 'DADOS_INVALIDOS';
  end if;
  if v_phone <> '' and length(v_phone) not between 10 and 11 then
    raise exception 'Telefone inválido. Use DDD + número.' using hint = 'DADOS_INVALIDOS';
  end if;

  -- modalidade
  begin
    v_ful := (p ->> 'fulfillment')::public.fulfillment_type;
  exception when others then
    raise exception 'Escolha entrega ou retirada.' using hint = 'DADOS_INVALIDOS';
  end;
  if v_ful is null then
    raise exception 'Escolha entrega ou retirada.' using hint = 'DADOS_INVALIDOS';
  end if;
  if v_ful = 'entrega' and not s.delivery_enabled then
    raise exception 'A entrega não está disponível no momento.' using hint = 'MODALIDADE_INDISPONIVEL';
  end if;
  if v_ful = 'retirada' and not s.pickup_enabled then
    raise exception 'A retirada no balcão não está disponível no momento.' using hint = 'MODALIDADE_INDISPONIVEL';
  end if;

  if v_ful = 'entrega' then
    if v_phone = '' then
      raise exception 'Informe um telefone para contato na entrega.' using hint = 'DADOS_INVALIDOS';
    end if;
    v_addr := jsonb_build_object(
      'street',     left(trim(coalesce(p #>> '{address,street}', '')), 120),
      'number',     left(trim(coalesce(p #>> '{address,number}', '')), 20),
      'district',   left(trim(coalesce(p #>> '{address,district}', '')), 80),
      'complement', left(trim(coalesce(p #>> '{address,complement}', '')), 80),
      'reference',  left(trim(coalesce(p #>> '{address,reference}', '')), 120)
    );
    if v_addr ->> 'street' = '' or v_addr ->> 'number' = '' or v_addr ->> 'district' = '' then
      raise exception 'Informe rua, número e bairro para a entrega.' using hint = 'DADOS_INVALIDOS';
    end if;
  end if;

  -- itens
  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'Seu carrinho está vazio.' using hint = 'CARRINHO_VAZIO';
  end if;
  if jsonb_array_length(v_items) > 50 then
    raise exception 'Pedido com itens demais. Fale com a loja pelo WhatsApp.' using hint = 'DADOS_INVALIDOS';
  end if;

  for it in select * from jsonb_array_elements(v_items) loop
    begin
      v_qty := (it ->> 'qty')::integer;
    exception when others then
      v_qty := null;
    end;
    if v_qty is null or v_qty < 1 or v_qty > 99 then
      raise exception 'Quantidade inválida.' using hint = 'DADOS_INVALIDOS';
    end if;

    select p2.*, c.name as category_name, c.active as category_active into prod
    from public.products p2 join public.categories c on c.id = p2.category_id
    where p2.id = it ->> 'product_id';
    if not found or not prod.active or not prod.category_active then
      raise exception 'Um dos produtos do carrinho saiu do cardápio. Revise seu pedido.' using hint = 'PRODUTO_INDISPONIVEL';
    end if;
    if not prod.available then
      raise exception '"%" está indisponível no momento. Remova do carrinho para continuar.', prod.name
        using hint = 'PRODUTO_INDISPONIVEL';
    end if;

    v_unit := prod.price;
    v_opts := '[]'::jsonb;
    v_sel := coalesce(it -> 'selections', '{}'::jsonb);
    if jsonb_typeof(v_sel) <> 'object' then v_sel := '{}'::jsonb; end if;

    -- grupos enviados precisam pertencer ao produto
    if exists (
      select 1 from jsonb_object_keys(v_sel) k
      where not exists (select 1 from public.product_option_groups pog where pog.product_id = prod.id and pog.group_id = k)
    ) then
      raise exception 'As opções de "%" mudaram. Remova e adicione o item de novo.', prod.name using hint = 'OPCOES_INVALIDAS';
    end if;

    for grp in
      select g.* from public.option_groups g
      join public.product_option_groups pog on pog.group_id = g.id
      where pog.product_id = prod.id
      order by pog.sort, g.sort
    loop
      v_ids := array(select distinct jsonb_array_elements_text(
        case when jsonb_typeof(v_sel -> grp.id) = 'array' then v_sel -> grp.id else '[]'::jsonb end));
      if grp.required and coalesce(array_length(v_ids, 1), 0) = 0 then
        raise exception 'Escolha "%" em "%".', grp.name, prod.name using hint = 'OPCOES_INVALIDAS';
      end if;
      if grp.type = 'single' and coalesce(array_length(v_ids, 1), 0) > 1 then
        raise exception 'Escolha só uma opção em "%".', grp.name using hint = 'OPCOES_INVALIDAS';
      end if;
      if grp.max_select is not null and coalesce(array_length(v_ids, 1), 0) > grp.max_select then
        raise exception 'Máximo de % opções em "%".', grp.max_select, grp.name using hint = 'OPCOES_INVALIDAS';
      end if;
      if coalesce(array_length(v_ids, 1), 0) > 0 then
        if (select count(*) from public.options o where o.group_id = grp.id and o.id = any (v_ids) and o.available)
           <> array_length(v_ids, 1) then
          raise exception 'Uma opção de "%" está indisponível. Remova e adicione o item de novo.', prod.name
            using hint = 'OPCOES_INVALIDAS';
        end if;
        for opt in select o.* from public.options o where o.group_id = grp.id and o.id = any (v_ids) order by o.sort loop
          v_unit := v_unit + opt.price;
          v_opts := v_opts || jsonb_build_object('group', grp.name, 'name', opt.name, 'price', opt.price);
        end loop;
      end if;
    end loop;

    v_removed := array(
      select distinct r from jsonb_array_elements_text(
        case when jsonb_typeof(it -> 'removed') = 'array' then it -> 'removed' else '[]'::jsonb end) r
      where r = any (prod.removable_ingredients));

    v_subtotal := v_subtotal + round(v_unit * v_qty, 2);
    v_price_from := v_price_from or prod.price_from;
    v_lines := v_lines || jsonb_build_object(
      'product_id', prod.id, 'product_name', prod.name,
      'category_id', prod.category_id, 'category_name', prod.category_name,
      'unit_price', round(v_unit, 2), 'qty', v_qty, 'total', round(v_unit * v_qty, 2),
      'price_from', prod.price_from, 'options', v_opts, 'removed', to_jsonb(v_removed),
      'notes', nullif(left(trim(coalesce(it ->> 'notes', '')), 140), ''));
  end loop;

  if s.min_order is not null and v_subtotal < s.min_order then
    raise exception 'O pedido mínimo é de R$ %.', to_char(s.min_order, 'FM999G990D00')
      using hint = 'PEDIDO_MINIMO';
  end if;

  if v_ful = 'entrega' then
    v_fee := s.delivery_fee;
    v_fee_pending := s.delivery_fee is null;
  end if;
  v_total := v_subtotal + coalesce(v_fee, 0);

  -- pagamento
  if jsonb_array_length(s.payment_methods) > 0 then
    select m.value into v_pay from jsonb_array_elements(s.payment_methods) as m(value) where m.value ->> 'id' = v_pay_id;
    if v_pay is null then
      raise exception 'Escolha a forma de pagamento.' using hint = 'DADOS_INVALIDOS';
    end if;
    if coalesce((v_pay ->> 'acceptsChange')::boolean, false) and nullif(p ->> 'change_for', '') is not null then
      begin
        v_change := (p ->> 'change_for')::numeric;
      exception when others then
        raise exception 'Valor do troco inválido.' using hint = 'DADOS_INVALIDOS';
      end;
      if v_change <= v_total then
        raise exception 'O troco precisa ser para um valor maior que o total.' using hint = 'DADOS_INVALIDOS';
      end if;
    end if;
  end if;

  -- proteção simples contra envio em massa
  if v_phone <> '' and (
    select count(*) from public.orders o
    where o.customer_phone = v_phone and o.created_at > now() - interval '10 minutes'
  ) >= 5 then
    raise exception 'Muitos pedidos seguidos deste telefone. Aguarde alguns minutos ou fale com a loja.'
      using hint = 'LIMITE';
  end if;

  if v_phone <> '' then
    insert into public.customers (name, phone, orders_count, last_order_at)
    values (v_name, v_phone, 1, now())
    on conflict (phone) do update
      set name = excluded.name, orders_count = public.customers.orders_count + 1, last_order_at = now()
    returning id into v_customer;
  end if;

  insert into public.orders (
    client_request_id, customer_id, customer_name, customer_phone, fulfillment, address,
    payment_method_id, payment_method_name, change_for, notes,
    subtotal, delivery_fee, delivery_fee_pending, total, has_price_from
  ) values (
    v_req, v_customer, v_name, nullif(v_phone, ''), v_ful, v_addr,
    v_pay ->> 'id', v_pay ->> 'name', v_change, v_notes,
    v_subtotal, v_fee, v_fee_pending, v_total, v_price_from
  ) returning * into v_order;

  for line in select * from jsonb_array_elements(v_lines) loop
    insert into public.order_items (order_id, product_id, product_name, category_id, category_name,
      unit_price, qty, total, price_from, options, removed, notes)
    values (v_order.id, line ->> 'product_id', line ->> 'product_name', line ->> 'category_id',
      line ->> 'category_name', (line ->> 'unit_price')::numeric, (line ->> 'qty')::integer,
      (line ->> 'total')::numeric, (line ->> 'price_from')::boolean, line -> 'options',
      array(select jsonb_array_elements_text(line -> 'removed')), line ->> 'notes');
  end loop;

  return jsonb_build_object('id', v_order.id, 'number', v_order.number,
    'tracking_token', v_order.tracking_token, 'total', v_order.total, 'subtotal', v_order.subtotal,
    'delivery_fee', v_order.delivery_fee, 'delivery_fee_pending', v_order.delivery_fee_pending,
    'status', v_order.status);
exception
  when unique_violation then
    -- dois envios simultâneos com o mesmo client_request_id
    if v_req is not null then
      select * into v_existing from public.orders where client_request_id = v_req;
      if found then
        return jsonb_build_object('id', v_existing.id, 'number', v_existing.number,
          'tracking_token', v_existing.tracking_token, 'total', v_existing.total,
          'subtotal', v_existing.subtotal, 'delivery_fee', v_existing.delivery_fee,
          'delivery_fee_pending', v_existing.delivery_fee_pending, 'status', v_existing.status);
      end if;
    end if;
    raise;
end $$;

-- ---------------------------------------------------------------------------
-- Acompanhamento do pedido pelo cliente (link com token secreto)
-- ---------------------------------------------------------------------------
create or replace function public.get_order_tracking(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'number', o.number,
    'status', o.status,
    'fulfillment', o.fulfillment,
    'customer_first_name', split_part(o.customer_name, ' ', 1),
    'created_at', o.created_at,
    'subtotal', o.subtotal,
    'delivery_fee', o.delivery_fee,
    'delivery_fee_pending', o.delivery_fee_pending,
    'total', o.total,
    'has_price_from', o.has_price_from,
    'payment_method_name', o.payment_method_name,
    'cancel_reason', o.cancel_reason,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('name', i.product_name, 'qty', i.qty, 'total', i.total,
        'options', i.options, 'removed', to_jsonb(i.removed), 'notes', i.notes) order by i.id)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('status', h.to_status, 'at', h.created_at) order by h.created_at, h.id)
      from public.order_status_history h where h.order_id = o.id), '[]'::jsonb)
  )
  from public.orders o
  where o.tracking_token = p_token
$$;

-- ---------------------------------------------------------------------------
-- Relatórios (somente administradores)
-- p_from / p_to: datas no fuso da loja, inclusivas. p_group: day | week | month
-- Faturamento = soma dos pedidos não cancelados no período.
-- ---------------------------------------------------------------------------
create or replace function public.admin_report(p_from date, p_to date, p_group text default 'day') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  tz text;
  v_start timestamptz;
  v_end timestamptz;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  if p_group not in ('day', 'week', 'month') then p_group := 'day'; end if;
  if p_to < p_from then
    raise exception 'Período inválido.';
  end if;
  select timezone into tz from public.store_settings where id = 1;
  tz := coalesce(tz, 'America/Sao_Paulo');
  v_start := p_from::timestamp at time zone tz;
  v_end := (p_to + 1)::timestamp at time zone tz;

  with o as (
    select x.*, (x.created_at at time zone tz) as local_ts
    from public.orders x
    where x.created_at >= v_start and x.created_at < v_end
  ),
  ok as (select * from o where status <> 'cancelado'),
  items as (
    select i.* from public.order_items i join ok on ok.id = i.order_id
  ),
  buckets as (
    select generate_series(date_trunc(p_group, p_from::timestamp), date_trunc(p_group, p_to::timestamp),
      ('1 ' || p_group)::interval) as b
  )
  select jsonb_build_object(
    'from', p_from, 'to', p_to, 'group', p_group,
    'summary', (select jsonb_build_object(
        'orders', (select count(*) from ok),
        'revenue', (select coalesce(sum(total), 0) from ok),
        'avg_ticket', (select coalesce(round(avg(total), 2), 0) from ok),
        'items_sold', (select coalesce(sum(qty), 0) from items),
        'delivery_fees', (select coalesce(sum(delivery_fee), 0) from ok),
        'cancelled', (select count(*) from o where status = 'cancelado'),
        'cancelled_value', (select coalesce(sum(total), 0) from o where status = 'cancelado'),
        'completed', (select count(*) from o where status = 'concluido'),
        'delivery_orders', (select count(*) from ok where fulfillment = 'entrega'),
        'pickup_orders', (select count(*) from ok where fulfillment = 'retirada'),
        'pending_fee_orders', (select count(*) from ok where delivery_fee_pending)
      )),
    'series', (select coalesce(jsonb_agg(jsonb_build_object(
        'bucket', to_char(b.b, 'YYYY-MM-DD'),
        'orders', coalesce(agg.n, 0), 'revenue', coalesce(agg.rev, 0),
        'cancelled', coalesce(agg.canc, 0)) order by b.b), '[]'::jsonb)
      from buckets b
      left join (
        select date_trunc(p_group, local_ts) as b,
          count(*) filter (where status <> 'cancelado') as n,
          sum(total) filter (where status <> 'cancelado') as rev,
          count(*) filter (where status = 'cancelado') as canc
        from o group by 1
      ) agg on agg.b = b.b),
    'top_products', (select coalesce(jsonb_agg(t order by t.qty desc, t.revenue desc), '[]'::jsonb) from (
        select product_name as name, sum(qty) as qty, sum(total) as revenue
        from items group by product_name order by sum(qty) desc, sum(total) desc limit 10) t),
    'categories', (select coalesce(jsonb_agg(t order by t.revenue desc), '[]'::jsonb) from (
        select coalesce(category_name, 'Sem categoria') as name, sum(qty) as qty, sum(total) as revenue
        from items group by 1) t),
    'payments', (select coalesce(jsonb_agg(t order by t.orders desc), '[]'::jsonb) from (
        select coalesce(payment_method_name, 'A combinar') as name, count(*) as orders, sum(total) as revenue
        from ok group by 1) t),
    'hours', (select coalesce(jsonb_agg(t order by t.hour), '[]'::jsonb) from (
        select extract(hour from local_ts)::integer as hour, count(*) as orders
        from ok group by 1) t),
    'cancelled_orders', (select coalesce(jsonb_agg(t order by t.created_at desc), '[]'::jsonb) from (
        select number, customer_name, total, cancel_reason, created_at
        from o where status = 'cancelado' order by created_at desc limit 50) t)
  ) into result;
  return result;
end $$;

-- ---------------------------------------------------------------------------
-- Permissões (GRANT) — o Supabase dá acesso amplo por padrão; aqui restringimos.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Cardápio e configurações: leitura pública, escrita só admin (via RLS)
grant select on public.categories, public.products, public.option_groups, public.options,
  public.product_option_groups, public.store_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.products, public.option_groups, public.options,
  public.product_option_groups to authenticated;
grant update on public.store_settings to authenticated;

-- Pedidos: só admin lê; admin só altera status e motivo do cancelamento
grant select on public.orders, public.order_items, public.order_status_history, public.customers,
  public.admins to authenticated;
grant update (status, cancel_reason) on public.orders to authenticated;

grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.get_order_tracking(uuid) to anon, authenticated;
grant execute on function public.store_is_open(timestamptz) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.admin_report(date, date, text) to authenticated;
-- funções usadas dentro de políticas e gatilhos
grant execute on function public.status_rank(public.order_status) to anon, authenticated;
grant execute on function public.minutes_of(text) to anon, authenticated;
grant execute on function public.touch_updated_at() to authenticated;
grant execute on function public.orders_before_update() to authenticated;
grant execute on function public.orders_log_status() to anon, authenticated;
-- make_admin: só pelo SQL Editor (postgres / service_role)

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.admins                enable row level security;
alter table public.store_settings        enable row level security;
alter table public.categories            enable row level security;
alter table public.products              enable row level security;
alter table public.option_groups         enable row level security;
alter table public.options               enable row level security;
alter table public.product_option_groups enable row level security;
alter table public.customers             enable row level security;
alter table public.orders                enable row level security;
alter table public.order_items           enable row level security;
alter table public.order_status_history  enable row level security;

create policy "admin vê o próprio cadastro" on public.admins
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "configurações públicas" on public.store_settings for select using (true);
create policy "admin altera configurações" on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "categorias ativas públicas" on public.categories
  for select using (active or (select public.is_admin()));
create policy "admin gerencia categorias" on public.categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "produtos ativos públicos" on public.products
  for select using (active or (select public.is_admin()));
create policy "admin gerencia produtos" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "grupos públicos" on public.option_groups for select using (true);
create policy "admin gerencia grupos" on public.option_groups
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "opções públicas" on public.options for select using (true);
create policy "admin gerencia opções" on public.options
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "vínculos públicos" on public.product_option_groups for select using (true);
create policy "admin gerencia vínculos" on public.product_option_groups
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admin vê clientes" on public.customers
  for select to authenticated using ((select public.is_admin()));
create policy "admin vê pedidos" on public.orders
  for select to authenticated using ((select public.is_admin()));
create policy "admin altera status" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin vê itens" on public.order_items
  for select to authenticated using ((select public.is_admin()));
create policy "admin vê histórico" on public.order_status_history
  for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Tempo real: o painel escuta pedidos e histórico; o site escuta cardápio e loja.
-- (O Realtime do Supabase respeita o RLS acima.)
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table
  public.orders, public.order_status_history, public.store_settings,
  public.categories, public.products, public.options, public.option_groups, public.product_option_groups;

-- ---------------------------------------------------------------------------
-- Fotos dos produtos (Supabase Storage): leitura pública, envio só admin
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produtos', 'produtos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
on conflict (id) do nothing;

create policy "admin envia fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'produtos' and (select public.is_admin()));
create policy "admin troca fotos" on storage.objects
  for update to authenticated using (bucket_id = 'produtos' and (select public.is_admin()));
create policy "admin apaga fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'produtos' and (select public.is_admin()));
