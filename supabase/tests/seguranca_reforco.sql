-- Testes do reforço de segurança (20261209000000_seguranca.sql).
-- Rode num banco de TESTE (psql -f), depois da migração, do seed e do reforço.
-- Tudo acontece dentro de uma transação desfeita no fim.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'dono@teste.com'),
  ('33333333-3333-3333-3333-333333333333', 'intruso@teste.com');
select public.make_admin('dono@teste.com', 'Dono');
update public.store_settings set open_mode = 'open', min_order = null;
create temp table t_ok (n int);
grant all on t_ok to anon, authenticated;

-- pedido simples de retirada
create function pg_temp.pedido(p_nome text, p_tel text default '') returns jsonb language sql as $$
  select jsonb_build_object('customer', jsonb_build_object('name', p_nome, 'phone', p_tel),
    'fulfillment', 'retirada', 'payment_method_id', 'pix',
    'items', jsonb_build_array(jsonb_build_object('product_id', 'fritas-g', 'qty', 1)))
$$;
grant execute on function pg_temp.pedido(text, text) to anon;

-- ===================== VISITANTE (anon) =====================
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select set_config('request.headers', '{"x-forwarded-for":"200.1.1.1, 10.0.0.1"}', true);

-- 1) o mesmo aparelho/IP só consegue 6 pedidos em 10 minutos (robô de spam)
do $$ declare i int; ok int := 0; begin
  for i in 1..10 loop
    begin
      perform public.place_order(pg_temp.pedido('Robo ' || i));
      ok := ok + 1;
    exception when others then
      if sqlerrm not like 'Muitos pedidos seguidos deste aparelho%' then raise; end if;
    end;
  end loop;
  assert ok = 6, format('limite por IP: esperado 6, passou %s', ok);
end $$;

-- 2) reenvio do mesmo pedido (duplo clique) devolve o mesmo pedido, mesmo no limite
select set_config('request.headers', '{"cf-connecting-ip":"200.2.2.2"}', true);
do $$ declare a jsonb; b jsonb; begin
  a := public.place_order(pg_temp.pedido('Cliente Real') || '{"client_request_id":"bbbbbbbb-0000-0000-0000-000000000001"}');
  b := public.place_order(pg_temp.pedido('Cliente Real') || '{"client_request_id":"bbbbbbbb-0000-0000-0000-000000000001"}');
  assert a ->> 'id' = b ->> 'id', 'reenvio criou pedido duplicado';
end $$;

-- 3) mesmo telefone em IPs diferentes: no máximo 5 em 10 minutos
do $$ declare i int; ok int := 0; begin
  for i in 1..8 loop
    perform set_config('request.headers', format('{"cf-connecting-ip":"201.0.0.%s"}', i), true);
    begin
      perform public.place_order(pg_temp.pedido('Mesmo Tel', '22988887777'));
      ok := ok + 1;
    exception when others then
      if sqlerrm not like 'Muitos pedidos seguidos deste telefone%' then raise; end if;
    end;
  end loop;
  assert ok = 5, format('limite por telefone: esperado 5, passou %s', ok);
end $$;

-- 4) teto geral: robô trocando de IP a cada pedido para em 40 por 5 minutos
reset role;
do $$ declare ja int; begin
  select coalesce(sum(hits), 0) into ja from private.rate_limits where bucket = 'geral';
  insert into t_ok values (ja);
end $$;
set local role anon;
do $$ declare i int; ok int := 0; ja int := (select n from t_ok); begin
  for i in 1..60 loop
    perform set_config('request.headers', format('{"cf-connecting-ip":"177.0.%s.%s"}', i / 200, i % 200), true);
    begin
      perform public.place_order(pg_temp.pedido('Robo distribuido ' || i));
      ok := ok + 1;
    exception when others then
      if sqlerrm not like 'Estamos recebendo muitos pedidos agora%' then raise; end if;
    end;
  end loop;
  assert ja + ok <= 40, format('teto geral furado: %s + %s', ja, ok);
end $$;
delete from t_ok;

-- 5) não dá para chamar a função interna nem ler a tabela de limites
do $$ begin
  perform private.place_order_core(pg_temp.pedido('Burlar'));
  raise exception 'anon chamou a função interna';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform * from private.rate_limits;
  raise exception 'anon leu a tabela de limites';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.make_admin('intruso@teste.com');
  raise exception 'anon virou admin';
exception when insufficient_privilege then null; end $$;

-- 6) entradas absurdas são recusadas com mensagem amigável
reset role;
delete from private.rate_limits;
set local role anon;
select set_config('request.headers', '{"cf-connecting-ip":"189.9.9.9"}', true);
do $$ begin
  perform public.place_order(pg_temp.pedido('Troco') || '{"payment_method_id":"dinheiro","change_for":"1e20"}');
  raise exception 'aceitou troco absurdo';
exception when raise_exception then assert sqlerrm = 'Valor do troco inválido.'; end $$;
do $$ begin
  perform public.place_order(pg_temp.pedido(repeat('A', 30000)));
  raise exception 'aceitou pedido gigante';
exception when raise_exception then assert sqlerrm like 'Pedido grande demais%'; end $$;
do $$ begin
  perform public.place_order('[1,2,3]'::jsonb);
  raise exception 'aceitou pedido que não é objeto';
exception when raise_exception then assert sqlerrm = 'Pedido inválido.'; end $$;
do $$ begin
  perform public.place_order(pg_temp.pedido('Robert''); drop table public.orders; --'));
end $$; -- texto com "SQL" é guardado como texto comum
reset role;
do $$ begin
  assert exists (select 1 from public.orders where customer_name like 'Robert''); drop table%'), 'injeção: texto não foi salvo como texto';
end $$;

-- ===================== ADMIN com verificação em duas etapas =====================
insert into auth.mfa_factors (user_id, status) values ('11111111-1111-1111-1111-111111111111', 'verified');
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"11111111-1111-1111-1111-111111111111","aal":"aal1"}', true);
do $$ begin
  assert not public.is_admin(), 'senha sem código deu acesso de admin';
  assert (select count(*) from public.orders) = 0, 'sessão sem código leu pedidos';
end $$;
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"11111111-1111-1111-1111-111111111111","aal":"aal2"}', true);
do $$ begin
  assert public.is_admin(), 'admin com código não entrou';
  assert (select count(*) from public.orders) > 0, 'admin com código não lê pedidos';
end $$;

-- links e textos perigosos no painel
do $$ begin
  update public.store_settings set instagram_url = 'javascript:alert(1)';
  raise exception 'aceitou link javascript:';
exception when check_violation then null; end $$;
do $$ begin
  update public.products set image_url = '" onerror="alert(1)' where id = 'fritas-g';
  raise exception 'aceitou endereço de imagem estranho';
exception when check_violation then null; end $$;
update public.products set image_url = 'https://gvblkujbnwammyysfpec.supabase.co/storage/v1/object/public/produtos/2026/a.webp' where id = 'fritas-g';

-- fotos: só nome gerado pelo painel e .webp
do $$ begin
  insert into storage.objects (bucket_id, name) values ('produtos', 'shell.php');
  raise exception 'aceitou arquivo .php';
exception when insufficient_privilege then null; end $$;
insert into storage.objects (bucket_id, name) values ('produtos', '2026/0f0e0d0c-1111-4222-8333-444455556666.webp');

-- usuário logado que NÃO é admin
select set_config('request.jwt.claims', '{"role":"authenticated","sub":"33333333-3333-3333-3333-333333333333","aal":"aal2"}', true);
do $$ begin
  assert not public.is_admin(), 'intruso virou admin';
  assert (select count(*) from public.orders) = 0, 'intruso leu pedidos';
  assert (select count(*) from public.customers) = 0, 'intruso leu clientes';
  update public.products set price = 0.01 where id = 'fritas-g';
  assert (select price from public.products where id = 'fritas-g') > 1, 'intruso mudou preço';
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('produtos', '2026/0f0e0d0c-1111-4222-8333-444455556667.webp');
  raise exception 'intruso enviou foto';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.admin_report(current_date, current_date, 'day');
  raise exception 'intruso viu relatório';
exception when insufficient_privilege or raise_exception then null; end $$;

-- ===================== acompanhamento =====================
reset role;
update public.orders set created_at = now() - interval '31 days'
 where id = (select id from public.orders order by created_at limit 1);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$ begin
  assert public.get_order_tracking((select gen_random_uuid())) is null, 'token inventado achou pedido';
end $$;
reset role;
create temp table t_tk as select tracking_token from public.orders where created_at < now() - interval '30 days' limit 1;
grant select on t_tk to anon;
set local role anon;
do $$ begin
  assert public.get_order_tracking((select tracking_token from t_tk)) is null, 'link antigo continuou funcionando';
end $$;
reset role;

-- funções criadas no futuro não ficam públicas sozinhas
create function public.funcao_nova_de_teste() returns int language sql as 'select 1';
set local role anon;
do $$ begin
  perform public.funcao_nova_de_teste();
  raise exception 'função nova ficou aberta ao público';
exception when insufficient_privilege then null; end $$;
reset role;

\echo 'TODOS OS TESTES DE SEGURANÇA PASSARAM'
rollback;
