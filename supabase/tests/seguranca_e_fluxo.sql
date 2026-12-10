-- Testes do banco: rode num banco de teste (psql -f). Tudo dentro de uma transação desfeita no fim.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'dono@teste.com'),
  ('22222222-2222-2222-2222-222222222222', 'cliente@teste.com');
select public.make_admin('dono@teste.com', 'Dono');
update public.store_settings set open_mode = 'open', delivery_fee = 6, min_order = 15;
-- adicional de teste
insert into public.option_groups (id, name, type, max_select) values ('g-extra', 'Adicionais', 'multiple', 2);
insert into public.options (id, group_id, name, price) values ('o-bacon', 'g-extra', 'Bacon', 5), ('o-ovo', 'g-extra', 'Ovo', 3);
insert into public.options (id, group_id, name, price, available) values ('o-off', 'g-extra', 'Esgotado', 1, false);
insert into public.product_option_groups values ('combo-smash-mordibacon', 'g-extra', 0);
update public.products set active = false where id = 'fritas-p';

-- ===================== VISITANTE (anon) =====================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

do $$ begin
  -- desativados ficam legíveis (para o tempo real), mas não podem ser comprados (testado abaixo)
  assert (select active from public.products where id = 'fritas-p') = false, 'anon vê flag de desativado';
  assert (select count(*) from public.products) = 82, 'anon lê o cardápio';
end $$;

do $$ begin
  perform * from public.orders;
  raise exception 'anon conseguiu ler pedidos';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from public.customers;
  raise exception 'anon conseguiu ler clientes';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.orders (customer_name, fulfillment, subtotal, total) values ('x', 'retirada', 0, 0);
  raise exception 'anon inseriu pedido direto';
exception when insufficient_privilege then null; end $$;
do $$ begin
  update public.products set price = 0.01 where id = 'fritas-g';
  raise exception 'anon alterou preço';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_report(current_date, current_date, 'day');
  raise exception 'anon acessou relatório';
exception when insufficient_privilege then null; end $$;

-- pedido válido de entrega (preço enviado pelo navegador é ignorado)
create temp table t_res (res jsonb, seq serial);
grant all on t_res to anon, authenticated;
insert into t_res (res) select public.place_order('{
  "client_request_id": "aaaaaaaa-0000-0000-0000-000000000001",
  "customer": {"name": "Maria Teste", "phone": "(22) 99999-1234"},
  "fulfillment": "entrega",
  "address": {"street": "Rua A", "number": "10", "district": "Centro"},
  "payment_method_id": "dinheiro", "change_for": "200",
  "items": [
    {"product_id": "combo-smash-mordibacon", "qty": 2, "selections": {"g-extra": ["o-bacon", "o-ovo"]}, "price": 0.01},
    {"product_id": "fritas-g", "qty": 1, "notes": "bem crocante"}
  ]}'::jsonb);
do $$ declare r jsonb := (select res from t_res order by seq limit 1); begin
  -- (42,90 + 5 + 3) * 2 + 21,90 = 123,70 ; + taxa 6 = 129,70
  assert (r ->> 'subtotal')::numeric = 123.70, 'subtotal recalculado: ' || (r ->> 'subtotal');
  assert (r ->> 'total')::numeric = 129.70, 'total com taxa: ' || (r ->> 'total');
  assert (r ->> 'number')::int >= 1001, 'número do pedido';
end $$;

-- reenvio do mesmo pedido não duplica
do $$ declare r jsonb; begin
  r := public.place_order('{"client_request_id": "aaaaaaaa-0000-0000-0000-000000000001", "customer": {"name": "Maria Teste"}, "fulfillment": "retirada", "items": []}'::jsonb);
  assert r ->> 'id' = (select res ->> 'id' from t_res order by seq limit 1), 'idempotência';
end $$;

-- acompanhamento pelo token
do $$ declare t jsonb; begin
  t := public.get_order_tracking(((select res from t_res order by seq limit 1) ->> 'tracking_token')::uuid);
  assert t ->> 'status' = 'novo', 'tracking status';
  assert jsonb_array_length(t -> 'items') = 2, 'tracking itens';
  assert t ->> 'customer_first_name' = 'Maria', 'só primeiro nome';
  assert not (t ? 'customer_phone'), 'tracking não expõe telefone';
  assert public.get_order_tracking(gen_random_uuid()) is null, 'token inválido';
end $$;

-- erros de validação
create or replace function pg_temp.expect_fail(payload jsonb, hint_code text) returns void language plpgsql as $$
declare h text; begin
  perform public.place_order(payload);
  raise exception 'esperava falha % e passou', hint_code;
exception when raise_exception then
  get stacked diagnostics h = pg_exception_hint;
  if h is distinct from hint_code then raise exception 'esperava % e veio % (%)', hint_code, h, sqlerrm; end if;
end $$;
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"fritas-p","qty":1}]}', 'PRODUTO_INDISPONIVEL');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"bebida-corona","qty":1}]}', 'PRODUTO_INDISPONIVEL');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"bebida-guaravita","qty":1}]}', 'PEDIDO_MINIMO');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"entrega","payment_method_id":"pix","items":[{"product_id":"fritas-g","qty":1}]}', 'DADOS_INVALIDOS');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"bitcoin","items":[{"product_id":"fritas-g","qty":1}]}', 'DADOS_INVALIDOS');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"fritas-g","qty":0}]}', 'DADOS_INVALIDOS');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"combo-smash-mordibacon","qty":1,"selections":{"g-extra":["o-off"]}}]}', 'OPCOES_INVALIDAS');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"fritas-g","qty":1,"selections":{"g-extra":["o-bacon"]}}]}', 'OPCOES_INVALIDAS');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[]}', 'CARRINHO_VAZIO');
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"dinheiro","change_for":"10","items":[{"product_id":"fritas-g","qty":1}]}', 'DADOS_INVALIDOS');

-- pedido de retirada sem telefone
insert into t_res (res) select public.place_order('{"customer":{"name":"João"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"fritas-g","qty":1}]}'::jsonb);

-- loja fechada
reset role;
update public.store_settings set open_mode = 'closed';
set local role anon;
select pg_temp.expect_fail('{"customer":{"name":"Jo"},"fulfillment":"retirada","payment_method_id":"pix","items":[{"product_id":"fritas-g","qty":1}]}', 'LOJA_FECHADA');
do $$ begin assert not public.store_is_open(), 'fechada'; end $$;

-- ===================== USUÁRIO LOGADO SEM SER ADMIN =====================
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"22222222-2222-2222-2222-222222222222"}', true);
do $$ begin
  assert (select count(*) from public.orders) = 0, 'não-admin não vê pedidos';
  assert (select count(*) from public.customers) = 0, 'não-admin não vê clientes';
  assert not public.is_admin(), 'não é admin';
end $$;
update public.store_settings set open_mode = 'open';
do $$ begin assert (select open_mode from public.store_settings) = 'closed', 'não-admin não altera loja'; end $$;
do $$ begin
  perform public.admin_report(current_date, current_date, 'day');
  raise exception 'não-admin acessou relatório';
exception when insufficient_privilege then null; end $$;

-- ===================== ADMIN =====================
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"11111111-1111-1111-1111-111111111111"}', true);
do $$ declare oid uuid := ((select res from t_res order by seq limit 1) ->> 'id')::uuid; n int; begin
  assert public.is_admin(), 'é admin';
  assert (select count(*) from public.orders) = 2, 'admin vê pedidos';
  assert (select count(*) from public.order_items where order_id = oid) = 2, 'admin vê itens';

  -- não pode mudar valores
  begin
    update public.orders set total = 1 where id = oid;
    raise exception 'admin alterou total';
  exception when insufficient_privilege then null; end;

  -- pular "saiu para entrega" em retirada é bloqueado; voltar 2 etapas é bloqueado
  update public.orders set status = 'confirmado' where id = oid and status = 'novo';
  get diagnostics n = row_count; assert n = 1, 'confirmou';
  -- concorrência: alguém já mudou → 0 linhas
  update public.orders set status = 'confirmado' where id = oid and status = 'novo';
  get diagnostics n = row_count; assert n = 0, 'controle de concorrência';
  update public.orders set status = 'em_preparo' where id = oid;
  update public.orders set status = 'pronto' where id = oid;
  begin
    update public.orders set status = 'confirmado' where id = oid;
    raise exception 'voltou duas etapas';
  exception when raise_exception then
    if sqlerrm not like 'Só é possível voltar%' then raise; end if;
  end;
  update public.orders set status = 'em_preparo' where id = oid; -- voltar uma etapa ok
  update public.orders set status = 'pronto' where id = oid;
  update public.orders set status = 'em_entrega' where id = oid;
  update public.orders set status = 'concluido' where id = oid;
  begin
    update public.orders set status = 'cancelado' where id = oid;
    raise exception 'cancelou concluído';
  exception when raise_exception then
    if sqlerrm not like 'Pedido concluído%' then raise; end if;
  end;
  assert (select count(*) from public.order_status_history where order_id = oid) = 8, 'histórico: ' || (select count(*) from public.order_status_history where order_id = oid);
  assert (select changed_by_name from public.order_status_history where order_id = oid and to_status = 'concluido') = 'Dono', 'quem alterou';
  assert (select completed_at is not null and dispatched_at is not null from public.orders where id = oid), 'carimbos';
end $$;

do $$ declare oid uuid := ((select res from t_res order by seq offset 1 limit 1) ->> 'id')::uuid; begin
  begin
    update public.orders set status = 'em_entrega' where id = oid;
    raise exception 'retirada foi para entrega';
  exception when raise_exception then
    if sqlerrm not like 'Pedido para retirada%' then raise; end if;
  end;
  update public.orders set status = 'cancelado', cancel_reason = 'Cliente desistiu' where id = oid;
  begin
    update public.orders set status = 'novo' where id = oid;
    raise exception 'reabriu cancelado';
  exception when raise_exception then
    if sqlerrm not like 'Este pedido foi cancelado%' then raise; end if;
  end;
end $$;

-- admin altera cardápio e loja
update public.products set price = 23.90, available = false where id = 'fritas-g';
update public.store_settings set open_mode = 'auto';
do $$ begin
  assert (select price from public.products where id = 'fritas-g') = 23.90, 'admin altera preço';
  assert (select open_mode from public.store_settings) = 'auto', 'admin altera loja';
  assert (select count(*) from public.products where id = 'fritas-p') = 1, 'admin vê desativado';
end $$;

-- relatório com dados reais
do $$ declare r jsonb := public.admin_report(current_date - 6, current_date, 'day'); begin
  assert (r #>> '{summary,orders}')::int = 1, 'relatório: pedidos não cancelados';
  assert (r #>> '{summary,revenue}')::numeric = 129.70, 'relatório: faturamento';
  assert (r #>> '{summary,cancelled}')::int = 1, 'relatório: cancelados';
  assert jsonb_array_length(r -> 'series') = 7, 'relatório: 7 dias';
  assert (r -> 'top_products' -> 0 ->> 'name') like 'Combo Smash Mordibacon%', 'mais vendido';
  assert (r -> 'payments' -> 0 ->> 'name') = 'Dinheiro', 'pagamento';
end $$;
do $$ declare r jsonb := public.admin_report(current_date - 60, current_date, 'month'); begin
  assert jsonb_array_length(r -> 'series') between 2 and 3, 'relatório mensal';
end $$;

reset role;
\echo 'TODOS OS TESTES DO BANCO PASSARAM'
rollback;
