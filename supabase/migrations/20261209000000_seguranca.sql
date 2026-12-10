-- =============================================================================
-- Mordidela — reforço de segurança (09/12/2026)
-- Rode no SQL Editor do Supabase DEPOIS dos scripts anteriores. Pode rodar mais
-- de uma vez sem problema.
--
-- O que muda:
--   1. Limite de pedidos (rate limit) por aparelho/IP, por telefone e geral,
--      contra robôs enchendo o painel de pedidos falsos.
--   2. Tamanho máximo do pedido enviado e valor de troco com teto.
--   3. Verificação em duas etapas (código do celular): quem ativar passa a
--      precisar do código para mexer em qualquer dado do painel, mesmo que
--      alguém descubra a senha.
--   4. Fotos: só WebP de até 3 MB, com nome gerado pelo painel.
--   5. Links e textos do painel com formato e tamanho limitados.
--   6. Funções e tabelas criadas no futuro NÃO ficam abertas ao público por padrão.
--   7. Link de acompanhamento do pedido expira depois de 30 dias.
-- =============================================================================

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Rate limit (janelas fixas). Guarda só um resumo (hash) do IP, nunca o IP.
-- ---------------------------------------------------------------------------
create table if not exists private.rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (bucket, window_start)
);
revoke all on private.rate_limits from public, anon, authenticated;

-- Conta uma tentativa e devolve false se passou do limite.
create or replace function private.rate_hit(p_bucket text, p_max integer, p_window interval)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_window)) * extract(epoch from p_window));
  v_hits integer;
begin
  insert into private.rate_limits (bucket, window_start, hits) values (p_bucket, v_start, 1)
  on conflict (bucket, window_start) do update set hits = private.rate_limits.hits + 1
  returning hits into v_hits;
  -- faxina de vez em quando
  if random() < 0.02 then
    delete from private.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits <= p_max;
end $$;
revoke execute on function private.rate_hit(text, integer, interval) from public, anon, authenticated;

-- IP de quem chamou a API (o Supabase repassa os cabeçalhos da requisição).
create or replace function private.client_ip() returns text
language sql stable set search_path = '' as $$
  select nullif(trim(coalesce(
    h ->> 'cf-connecting-ip',
    h ->> 'x-real-ip',
    split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1)
  )), '')
  from (select coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb as h) x
$$;
revoke execute on function private.client_ip() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. place_order: a função original vira "private.place_order_core" (inalcançável
--    pela internet) e a pública passa a ser uma porta com as checagens extras.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'place_order'
      and pg_get_functiondef(p.oid) not like '%private.place_order_core%'
  ) then
    execute 'drop function if exists private.place_order_core(jsonb)';
    execute 'alter function public.place_order(jsonb) set schema private';
    execute 'alter function private.place_order(jsonb) rename to place_order_core';
  end if;
end $$;
revoke execute on function private.place_order_core(jsonb) from public, anon, authenticated;

create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_req   uuid;
  v_ip    text := private.client_ip();
  v_phone text := regexp_replace(coalesce(p #>> '{customer,phone}', ''), '\D', '', 'g');
  v_change numeric;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    raise exception 'Pedido inválido.' using hint = 'DADOS_INVALIDOS';
  end if;
  if octet_length(p::text) > 20000 then
    raise exception 'Pedido grande demais. Fale com a loja pelo WhatsApp.' using hint = 'DADOS_INVALIDOS';
  end if;

  -- reenvio do mesmo pedido (duplo clique / internet caiu): não conta no limite
  begin
    v_req := nullif(p ->> 'client_request_id', '')::uuid;
  exception when others then
    v_req := null;
  end;
  if v_req is not null and exists (select 1 from public.orders where client_request_id = v_req) then
    return private.place_order_core(p);
  end if;

  -- troco: número razoável
  if nullif(p ->> 'change_for', '') is not null then
    begin
      v_change := (p ->> 'change_for')::numeric;
    exception when others then
      raise exception 'Valor do troco inválido.' using hint = 'DADOS_INVALIDOS';
    end;
    if v_change < 0 or v_change > 5000 then
      raise exception 'Valor do troco inválido.' using hint = 'DADOS_INVALIDOS';
    end if;
  end if;

  -- limites (desfeitos automaticamente se o pedido for recusado)
  if v_ip is not null and not private.rate_hit('ip:' || encode(sha256(convert_to(v_ip, 'UTF8')), 'hex'), 6, interval '10 minutes') then
    raise exception 'Muitos pedidos seguidos deste aparelho. Aguarde alguns minutos ou fale com a loja pelo WhatsApp.'
      using hint = 'LIMITE';
  end if;
  if length(v_phone) between 10 and 11 and not private.rate_hit('tel:' || encode(sha256(convert_to(v_phone, 'UTF8')), 'hex'), 5, interval '10 minutes') then
    raise exception 'Muitos pedidos seguidos deste telefone. Aguarde alguns minutos ou fale com a loja.'
      using hint = 'LIMITE';
  end if;
  if not private.rate_hit('geral', 40, interval '5 minutes') then
    raise exception 'Estamos recebendo muitos pedidos agora. Tente de novo em alguns minutos ou chame no WhatsApp.'
      using hint = 'LIMITE';
  end if;

  return private.place_order_core(p);
end $$;
revoke execute on function public.place_order(jsonb) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Administrador com verificação em duas etapas (MFA)
--    Se o usuário ativou o código no celular, a sessão só vale como admin
--    depois de digitar o código (nível "aal2"). Sem MFA ativado, segue igual.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
    and (
      coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status::text = 'verified'
      )
    )
$$;

-- ---------------------------------------------------------------------------
-- 4. Fotos dos produtos
-- ---------------------------------------------------------------------------
update storage.buckets
   set allowed_mime_types = array['image/webp'], file_size_limit = 3145728
 where id = 'produtos';

drop policy if exists "admin envia fotos" on storage.objects;
create policy "admin envia fotos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'produtos'
    and (select public.is_admin())
    and name ~ '^[0-9]{4}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
  );
drop policy if exists "admin troca fotos" on storage.objects;
create policy "admin troca fotos" on storage.objects
  for update to authenticated
  using (bucket_id = 'produtos' and (select public.is_admin()))
  with check (
    bucket_id = 'produtos'
    and (select public.is_admin())
    and name ~ '^[0-9]{4}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
  );

-- ---------------------------------------------------------------------------
-- 5. Formatos e tamanhos dos campos editados no painel
--    (NOT VALID = vale para tudo que for salvo daqui em diante, sem travar
--    o script por causa de algum dado antigo)
-- ---------------------------------------------------------------------------
do $$
declare c record;
begin
  for c in select * from (values
    ('products', 'products_image_url_seguro',
     'image_url is null or image_url ~ ''^(/images/[A-Za-z0-9/_.-]+|https://[A-Za-z0-9.-]+/[A-Za-z0-9/_.%~+-]+)$'''),
    ('products', 'products_textos_tamanho',
     'length(description) <= 1000 and coalesce(length(image_alt), 0) <= 200 and coalesce(length(promo_conditions), 0) <= 300 and cardinality(ingredients) <= 40 and cardinality(removable_ingredients) <= 40 and cardinality(combo_items) <= 20'),
    ('categories', 'categories_tagline_tamanho', 'coalesce(length(tagline), 0) <= 200'),
    ('store_settings', 'store_instagram_url_seguro',
     'instagram_url = '''' or instagram_url ~ ''^https://(www\.)?instagram\.com/[A-Za-z0-9._/-]*$'''),
    ('store_settings', 'store_textos_tamanho',
     'length(closed_message) <= 300 and length(name) <= 60 and length(complement) <= 60 and length(whatsapp_display) <= 30 and length(phone_display) <= 30 and length(instagram_handle) <= 60 and length(address_street) <= 160 and length(address_district) <= 80 and length(address_city) <= 80 and length(address_state) <= 30 and cardinality(delivery_regions) <= 100'),
    ('orders', 'orders_cancel_reason_tamanho', 'coalesce(length(cancel_reason), 0) <= 300')
  ) as t(tbl, name, expr) loop
    if not exists (select 1 from pg_constraint where conname = c.name) then
      execute format('alter table public.%I add constraint %I check (%s) not valid', c.tbl, c.name, c.expr);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 6. Nada novo fica público sem querer
-- ---------------------------------------------------------------------------
-- (o Postgres dá EXECUTE a todos por padrão; só a regra global tira isso)
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
revoke execute on function public.make_admin(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. Acompanhamento: o link do pedido para de funcionar depois de 30 dias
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
    and o.created_at > now() - interval '30 days'
$$;
revoke execute on function public.get_order_tracking(uuid) from public;
grant execute on function public.get_order_tracking(uuid) to anon, authenticated;
