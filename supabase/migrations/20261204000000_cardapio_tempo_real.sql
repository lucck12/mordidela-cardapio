-- Produto/categoria desativados continuam legíveis pelo site (os dados não são sigilosos),
-- para que o Realtime avise o cardápio aberto e ele tire o item da tela na hora.
-- (O Realtime não envia a mudança para quem deixa de enxergar a linha pelo RLS.)
-- O site filtra os inativos e a função place_order continua recusando produto inativo.
drop policy if exists "produtos ativos públicos" on public.products;
drop policy if exists "cardápio público" on public.products;
create policy "cardápio público" on public.products for select using (true);

drop policy if exists "categorias ativas públicas" on public.categories;
drop policy if exists "categorias públicas" on public.categories;
create policy "categorias públicas" on public.categories for select using (true);
