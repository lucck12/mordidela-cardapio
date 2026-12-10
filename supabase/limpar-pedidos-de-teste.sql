-- Apaga SOMENTE os pedidos de teste feitos durante a implantação
-- (cliente "TESTE Claude (apagar)", telefone 22 99999-0000). Rode no SQL Editor.
delete from public.orders where customer_name like 'TESTE Claude%';
delete from public.customers where phone = '22999990000';
-- Opcional: reiniciar a numeração para o primeiro pedido real ser o #1001
-- (só rode se não houver nenhum pedido real ainda)
-- alter table public.orders alter column number restart with 1001;
