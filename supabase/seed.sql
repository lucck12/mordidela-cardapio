-- Gerado por scripts/gerar-seed.ts a partir do cardápio que estava no código.
-- Rode depois da migração. Pode rodar de novo: atualiza sem duplicar.
begin;
insert into public.store_settings (id, name, complement, whatsapp_number, whatsapp_display, instagram_handle, instagram_url,
  address_street, address_district, address_city, address_state, address_postal_code, timezone, hours,
  delivery_enabled, pickup_enabled, delivery_regions, delivery_fee, min_order, payment_methods)
values (1, 'Mordidela', 'Burger & Grill', '5522992295300', '(22) 99229-5300',
  '@mordidelanovafriburgo', 'https://www.instagram.com/mordidelanovafriburgo/', 'Rua Monsenhor Miranda, 20, Loja 1', 'Centro',
  'Nova Friburgo', 'RJ', '28610-230', 'America/Sao_Paulo',
  '[{"day":1,"open":null,"close":null},{"day":2,"open":"16:40","close":"23:00"},{"day":3,"open":"16:40","close":"23:00"},{"day":4,"open":"16:40","close":"23:00"},{"day":5,"open":"16:40","close":"23:30"},{"day":6,"open":"16:40","close":"23:30"},{"day":0,"open":"16:40","close":"23:30"}]'::jsonb,
  true, true, array['Nova Friburgo']::text[],
  null, null, '[{"id":"pix","name":"Pix"},{"id":"credito","name":"Cartão de crédito"},{"id":"debito","name":"Cartão de débito"},{"id":"dinheiro","name":"Dinheiro","acceptsChange":true}]'::jsonb)
on conflict (id) do nothing;
insert into public.categories (id, name, tagline, sort) values ('combos', 'Combos', null, 0)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.categories (id, name, tagline, sort) values ('artesanais', 'Artesanais', 'Artesanais de respeito', 10)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.categories (id, name, tagline, sort) values ('classicos', 'Clássicos', null, 20)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.categories (id, name, tagline, sort) values ('mordibox', 'Mordibox', 'Pra dividir', 30)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.categories (id, name, tagline, sort) values ('refeicoes', 'Refeições', null, 40)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.categories (id, name, tagline, sort) values ('porcoes', 'Porções', null, 50)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.categories (id, name, tagline, sort) values ('molhos', 'Molhos da casa', null, 60)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.categories (id, name, tagline, sort) values ('bebidas', 'Bebidas', null, 70)
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('combo-double-mordicheddar', 'combos', 'Combo Double Mordicheddar + Fritas + Refri', 'Double Mordicheddar, batata frita e refrigerante.', '{}'::text[], 42.9, true,
  null, 1, '/images/produtos/7a4773393738294d781a9576dab80bb5.webp', 'Combo Double Mordicheddar com fritas e refrigerante', false,
  true, true, true, array['Double Mordicheddar', 'Fritas', 'Refrigerante']::text[], null,
  '{}'::text[], false, 0)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('combo-smash-mordipicles', 'combos', 'Combo Smash Mordipicles + Fritas + Refri', 'Smash Mordipicles, batata frita e refrigerante.', '{}'::text[], 42.9, true,
  null, 1, '/images/produtos/9f58c5e99fae1be4c8711309f5ed6488.webp', 'Combo Smash Mordipicles com fritas e refrigerante', false,
  true, true, true, array['Smash Mordipicles', 'Fritas', 'Refrigerante']::text[], null,
  '{}'::text[], false, 10)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('combo-smash-mordibacon', 'combos', 'Combo Smash Mordibacon + Fritas + Refri', 'Smash Mordibacon, batata frita e refrigerante.', '{}'::text[], 42.9, true,
  null, 1, '/images/produtos/19fe534acbb30164685bc207ed6d3260.webp', 'Combo Smash Mordibacon com fritas e refrigerante', false,
  true, true, true, array['Smash Mordibacon', 'Fritas', 'Refrigerante']::text[], null,
  '{}'::text[], false, 20)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('combo-mordicheddar-frango-guaravita', 'combos', 'Mordicheddar + Fritas + Frango Empanado + Guaravita', '1 Mordicheddar, fritas, frango empanado e Guaravita.', '{}'::text[], 79.9, true,
  null, 1, '/images/produtos/bd38ba0f0a6dafdfb4e974b40d55a0fe.webp', 'Combo com Mordicheddar, fritas, frango empanado e Guaravita', false,
  true, true, true, array['1 Mordicheddar', 'Fritas', 'Frango empanado', 'Guaravita']::text[], null,
  '{}'::text[], false, 30)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordikids', 'combos', 'Mordikids', 'Smash Mordicheddar com barbecue (sem maionese), fritas, Kapo e Mini Finni.', '{}'::text[], 32.9, false,
  null, null, '/images/produtos/9b8bef117328c5f4146d462dbdef9bd3.webp', 'Combo infantil Mordikids', false,
  true, true, true, array['Smash Mordicheddar com barbecue, sem maionese', 'Fritas', 'Kapo', 'Mini Finni']::text[], null,
  '{}'::text[], false, 40)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('fritas-refri', 'combos', 'Fritas + Refri', 'Porção de fritas com refrigerante.', '{}'::text[], 14.9, true,
  null, 1, '/images/produtos/797b37cedddc1db99c40fddb56e1245d.webp', 'Fritas com refrigerante', false,
  true, true, true, array['Fritas', 'Refrigerante']::text[], null,
  '{}'::text[], false, 50)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordicostela', 'artesanais', 'Mordicostela', 'Blend de costela 150g, mordinese, muçarela, cebola roxa e farofa de bacon.', array['Blend de costela 150g', 'Mordinese', 'Muçarela', 'Cebola roxa', 'Farofa de bacon']::text[], 39.9, true,
  null, null, '/images/produtos/88e2e9c73d5c99cc4fb0fcf0c85d051e.webp', 'Hambúrguer Mordicostela', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 60)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordicrispy', 'artesanais', 'Mordicrispy', 'Blend 120g, mordinese, muçarela, catupiry e cebola crispy.', array['Blend 120g', 'Mordinese', 'Muçarela', 'Catupiry', 'Cebola crispy']::text[], 39.9, true,
  null, null, '/images/produtos/aa32865d7e314de44c901fce32311a77.webp', 'Hambúrguer Mordicrispy', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 70)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordipicanha', 'artesanais', 'Mordipicanha', 'Blend de picanha 150g, maionese, queijo coalho e geleia de bacon.', array['Blend de picanha 150g', 'Maionese', 'Queijo coalho', 'Geleia de bacon']::text[], 44.9, true,
  null, null, '/images/produtos/cc4e22bd5cf1877d41316a90994e49e0.webp', 'Hambúrguer Mordipicanha', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 80)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('supercheddar', 'artesanais', 'Supercheddar', 'Blend 150g, maionese, cheddar empanado e bacon.', array['Blend 150g', 'Maionese', 'Cheddar empanado', 'Bacon']::text[], 39.9, true,
  null, null, '/images/produtos/54b18bcb13bb9111f30c278deca14f00.webp', 'Hambúrguer Supercheddar', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 90)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('australian-cheddar', 'artesanais', 'Australian Cheddar', 'Pão australiano, blend 120g, cheddar, cebola caramelizada, bacon e barbecue.', array['Pão australiano', 'Blend 120g', 'Cheddar', 'Cebola caramelizada', 'Bacon', 'Barbecue']::text[], 36.9, true,
  null, null, '/images/produtos/5aaada3d550e7fe801b2f3a4ad11b524.webp', 'Hambúrguer Australian Cheddar', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 100)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('australian-double-cheddar', 'artesanais', 'Australian Double Cheddar', 'Pão australiano, dois blends 120g, cheddar, cebola caramelizada, bacon e barbecue.', array['Pão australiano', '2 blends 120g', 'Cheddar', 'Cebola caramelizada', 'Bacon', 'Barbecue']::text[], 46.9, true,
  null, null, '/images/produtos/6277fe7cd63c873316f90869a8b76e37.webp', 'Hambúrguer Australian Double Cheddar', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 110)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('australian-catupiry', 'artesanais', 'Australian Catupiry', 'Pão australiano, blend 120g, catupiry, alho assado, bacon e maionese.', array['Pão australiano', 'Blend 120g', 'Catupiry', 'Alho assado', 'Bacon', 'Maionese']::text[], 36.9, true,
  null, null, '/images/produtos/ac04038a076cc82a733d0af40d7ef333.webp', 'Hambúrguer Australian Catupiry', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 120)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('australian-double-catupiry', 'artesanais', 'Australian Double Catupiry', 'Pão australiano, dois blends 120g, catupiry, alho assado, bacon e maionese.', array['Pão australiano', '2 blends 120g', 'Catupiry', 'Alho assado', 'Bacon', 'Maionese']::text[], 46.9, true,
  null, null, '/images/produtos/2703c965a31a79fe27e0d6a21df1016a.webp', 'Hambúrguer Australian Double Catupiry', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 130)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('australian-catupiry-supreme', 'artesanais', 'Australian Catupiry Supreme', 'Descrição a confirmar com a Mordidela.', '{}'::text[], 39.9, true,
  null, 1, '/images/produtos/ea0e12ea77e2e99ff9af8d7897b1bd54.webp', 'Hambúrguer Australian Catupiry Supreme', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], true, 140)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('smash-mordicheese', 'classicos', 'Smash Mordicheese', 'Smash 70g, muçarela e molho especial.', array['Smash 70g', 'Muçarela', 'Molho especial']::text[], 22.9, true,
  null, null, '/images/produtos/ce0da6a581281db96247c4c2fd111e0b.webp', 'Hambúrguer Smash Mordicheese', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 150)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('smash-mordibacon', 'classicos', 'Smash Mordibacon', 'Smash 70g, bacon, muçarela e molho.', array['Smash 70g', 'Bacon', 'Muçarela', 'Molho']::text[], 26.9, true,
  null, null, '/images/produtos/bc61df58cdd4daa8af215c5995ea235a.webp', 'Hambúrguer Smash Mordibacon', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 160)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('smash-mordipicles', 'classicos', 'Smash Mordipicles', 'Smash, cheddar, picles e molho especial.', array['Smash', 'Cheddar', 'Picles', 'Molho especial']::text[], 22.9, true,
  null, 1, '/images/produtos/adc045eada1acee2fedb8b06c19328c0.webp', 'Hambúrguer Smash Mordipicles', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 170)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('double-mordicheedar', 'classicos', 'Double Mordicheedar', 'Dois smashes 50g, cheddar e molho.', array['2 smashes 50g', 'Cheddar', 'Molho']::text[], 26.9, true,
  null, null, '/images/produtos/38155091177e7cb0840e55e36cb7d825.webp', 'Hambúrguer Double Mordicheedar', true,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 180)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordicheese', 'classicos', 'Mordicheese', 'Blend 120g, molho e muçarela.', array['Blend 120g', 'Molho', 'Muçarela']::text[], 27.9, true,
  null, null, '/images/produtos/b70d1500c0918124eef9fc70d7a1f561.webp', 'Hambúrguer Mordicheese', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 190)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordicheedar', 'classicos', 'Mordicheedar', 'Blend 120g, barbecue, cheddar e cebola caramelizada.', array['Blend 120g', 'Barbecue', 'Cheddar', 'Cebola caramelizada']::text[], 28.9, true,
  null, null, '/images/produtos/178157a3ccb99c4c10aab9b744290454.webp', 'Hambúrguer Mordicheedar', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 200)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordichicken-bacon', 'classicos', 'Mordichicken Bacon', 'Tiras de frango empanadas, muçarela, molho, alface, tomate e bacon.', array['Tiras de frango empanadas', 'Muçarela', 'Molho', 'Alface', 'Tomate', 'Bacon']::text[], 29.9, true,
  null, null, '/images/produtos/968c425d8152fae168bc27190eb896c8.webp', 'Hambúrguer Mordichicken Bacon', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 210)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordibacon', 'classicos', 'Mordibacon', 'Blend 120g, tomate, alface, queijo, bacon e molho especial.', array['Blend 120g', 'Tomate', 'Alface', 'Queijo', 'Bacon', 'Molho especial']::text[], 31.9, true,
  null, null, '/images/produtos/29b8444f32353bc15e62cb1bc7f2f23f.webp', 'Hambúrguer Mordibacon', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 220)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordidao', 'classicos', 'Mordidão', 'Blend 120g, tomate, cebola roxa, parmesão, bacon e alface.', array['Blend 120g', 'Tomate', 'Cebola roxa', 'Parmesão', 'Bacon', 'Alface']::text[], 33.9, true,
  null, null, '/images/produtos/68de49929c56e5df9bb20d8d32d48b9c.webp', 'Hambúrguer Mordidão', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 230)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bacon-catupiry', 'classicos', 'Bacon Catupiry', 'Blend 120g, maionese de bacon, catupiry e alho assado.', array['Blend 120g', 'Maionese de bacon', 'Catupiry', 'Alho assado']::text[], 34.9, true,
  null, null, '/images/produtos/e035b1b50eb129d20b5819f83a6047ba.webp', 'Hambúrguer Bacon Catupiry', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 240)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordiegg', 'classicos', 'Mordiegg', 'Blend 120g, muçarela, bacon, ovo, alface, tomate e molho.', array['Blend 120g', 'Muçarela', 'Bacon', 'Ovo', 'Alface', 'Tomate', 'Molho']::text[], 34.9, true,
  null, null, '/images/produtos/1a0d0a98a5c8bd730b8692a7769173de.webp', 'Hambúrguer Mordiegg', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 250)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('double-mordionion', 'classicos', 'Double Mordionion', 'Dois blends 120g, muçarela e três onion rings.', array['2 blends 120g', 'Muçarela', '3 onion rings']::text[], 33.21, false,
  36.9, null, '/images/produtos/e0335ebfe7428a8aba59ad687ee36312.webp', 'Hambúrguer Double Mordionion', true,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 260)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordicheese-supreme', 'classicos', 'Mordicheese Supreme', 'Blend 120g, duas fatias de muçarela, muçarela empanada e molho.', array['Blend 120g', '2 fatias de muçarela', 'Muçarela empanada', 'Molho']::text[], 36.9, true,
  null, null, '/images/produtos/be38fce764aaae3f58c6dcb76e8ffe0a.webp', 'Hambúrguer Mordicheese Supreme', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 270)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordi-max', 'classicos', 'Mordi Max', 'Dois blends 120g, três fatias de muçarela, cheddar e bacon.', array['2 blends 120g', '3 fatias de muçarela', 'Cheddar', 'Bacon']::text[], 39.9, true,
  null, null, '/images/produtos/e4fa8f6e1b0e5a3de320db01a118051b.webp', 'Hambúrguer Mordi Max', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 280)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('triple-mordicheese', 'classicos', 'Triple Mordicheese', 'Três blends 120g, muçarela e molho.', array['3 blends 120g', 'Muçarela', 'Molho']::text[], 39.9, true,
  null, null, '/images/produtos/bbda9d652857164fdd4afc0966784a86.webp', 'Hambúrguer Triple Mordicheese', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 290)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordiveggie', 'classicos', 'Mordiveggie', 'Muçarela empanada, salada fresca e molho.', array['Muçarela empanada', 'Salada fresca', 'Molho']::text[], 27.9, true,
  null, null, '/images/produtos/b6e6fec69d94da29fd499452d3ea9951.webp', 'Hambúrguer vegetariano Mordiveggie', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 300)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordibox-1', 'mordibox', 'Mordibox I', 'Double Mordicheedar, Smash Mordibacon, Smash Mordicheese, tiras de frango, fritas temperadas e dois molhos especiais.', '{}'::text[], 89.9, true,
  null, 3, '/images/produtos/0fd9ece536ac92f475dd03a485274896.webp', 'Mordibox I para compartilhar', true,
  true, true, true, array['1 Double Mordicheedar', '1 Smash Mordibacon', '1 Smash Mordicheese', 'Tiras de frango', 'Fritas temperadas', '2 molhos especiais']::text[], null,
  '{}'::text[], false, 310)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordibox-2', 'mordibox', 'Mordibox II', '2 Double Mordicheddar, Smash Mordibacon, Smash Mordicheese e fritas com cheddar.', '{}'::text[], 98.97, true,
  null, null, '/images/produtos/052467f08df6f8b0da2446d48e121432.webp', 'Mordibox II para compartilhar', true,
  true, true, true, array['2 Double Mordicheddar', '1 Smash Mordibacon', '1 Smash Mordicheese', 'Fritas com cheddar']::text[], null,
  '{}'::text[], false, 320)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordibox-3', 'mordibox', 'Mordibox III', '2 Mordibacon, 10 onion rings, porção de batata com cheddar e 3 molhos especiais.', '{}'::text[], 97.97, true,
  null, 3, '/images/produtos/25ad9842f976d013dcae83542c73e024.webp', 'Mordibox III para compartilhar', false,
  true, true, true, array['2 Mordibacon', '10 onion rings', 'Porção de batata com cheddar', '3 molhos especiais']::text[], null,
  '{}'::text[], false, 330)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mordibox-galera', 'mordibox', 'Mordibox da Galera', '2 Double Mordicheedar, 2 Smash Mordibacon, 2 Smash Mordicheese, porção de batata, Guaraná Kuat 2L e 3 molhos especiais.', '{}'::text[], 139.97, true,
  null, 4, '/images/produtos/8aefa3aba563679ef397dee8a583d1fc.webp', 'Mordibox da Galera para compartilhar', false,
  true, true, true, array['2 Double Mordicheedar', '2 Smash Mordibacon', '2 Smash Mordicheese', '1 porção de batata', 'Guaraná Kuat 2L', '3 molhos especiais']::text[], null,
  '{}'::text[], false, 340)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('tiras-frango-crocantes', 'refeicoes', 'Refeição Tiras de Frango Crocantes', 'Tiras de frango, arroz, feijão, farofa, fritas e salada.', array['Tiras de frango', 'Arroz', 'Feijão', 'Farofa', 'Fritas', 'Salada']::text[], 24.1, true,
  null, 1, '/images/produtos/7dcfc22d2b961d17f071e081605d6540.webp', 'Refeição com tiras de frango crocantes', true,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 350)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('file-frango-grelhado', 'refeicoes', 'Filé de Frango Grelhado', 'Refeição com filé de frango grelhado.', '{}'::text[], 23.9, true,
  null, 1, '/images/produtos/66aa3f5420ef6947e3752afb3417966d.webp', 'Refeição com filé de frango grelhado', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 360)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('omelete', 'refeicoes', 'Omelete', 'Omelete com até 3 complementos, arroz, fritas, feijão, farofa e salada.', array['Omelete (até 3 complementos)', 'Arroz', 'Fritas', 'Feijão', 'Farofa', 'Salada']::text[], 24.9, true,
  null, null, '/images/produtos/461c83fa38e0923ccac508ba9a295e43.webp', 'Refeição com omelete', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 370)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('burguer-a-cavalo', 'refeicoes', 'Refeição Burguer à Cavalo Premium', 'Arroz, blend de hambúrguer, ovo frito, fritas, feijão, farofa e salada.', array['Arroz', 'Blend de hambúrguer', 'Ovo frito', 'Fritas', 'Feijão', 'Farofa', 'Salada']::text[], 27.9, true,
  null, null, '/images/produtos/2d4c9d43777bf53f4c1b028ee1a97292.webp', 'Refeição burguer à cavalo', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 380)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('burguer-parmegiana', 'refeicoes', 'Refeição Búrguer à Parmegiana Premium', 'Arroz, hambúrguer à parmegiana, fritas e salada (feijão opcional).', array['Arroz', 'Hambúrguer à parmegiana', 'Fritas', 'Salada', 'Feijão opcional']::text[], 27.9, true,
  null, null, '/images/produtos/1c275caae8840dde105fe58e9177ab25.webp', 'Refeição búrguer à parmegiana', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 390)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('strogonoff-frango', 'refeicoes', 'Refeição Strogonoff de Frango Especial', 'Strogonoff de frango, arroz, fritas e salada.', array['Strogonoff de frango', 'Arroz', 'Fritas', 'Salada']::text[], 27.9, true,
  null, null, '/images/produtos/e1149c091419c2525df9e9eb4f9adc9d.webp', 'Refeição strogonoff de frango', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 400)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('frango-parmegiana', 'refeicoes', 'Frango à Parmegiana', 'Frango empanado, molho de tomate, queijo derretido, arroz, fritas, farofa, feijão e salada.', array['Frango empanado', 'Molho de tomate', 'Queijo', 'Arroz', 'Fritas', 'Farofa', 'Feijão', 'Salada']::text[], 29.9, true,
  null, null, '/images/produtos/9062785ade2a2deb2028b489991fcbf6.webp', 'Refeição frango à parmegiana', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 410)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('mista-supreme', 'refeicoes', 'Mista Supreme', 'Frango, contra filé, linguiça mineira, arroz, fritas, farofa, feijão e salada.', array['Frango', 'Contra filé', 'Linguiça mineira', 'Arroz', 'Fritas', 'Farofa', 'Feijão', 'Salada']::text[], 34.9, true,
  null, 1, '/images/produtos/9ec35959aced6f7a875a8c9498613371.webp', 'Refeição Mista Supreme', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 420)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('contra-file-deluxe', 'refeicoes', 'Contra Filé Deluxe', 'Contra filé grelhado, arroz, fritas, salada, feijão e farofa.', array['Contra filé grelhado', 'Arroz', 'Fritas', 'Salada', 'Feijão', 'Farofa']::text[], 34.9, true,
  null, null, '/images/produtos/80790bacfdb4687f36c9c24594d4939a.webp', 'Refeição contra filé deluxe', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 430)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('alcatra-parmegiana', 'refeicoes', 'Alcatra à Parmegiana', 'Alcatra empanada, molho de tomate, muçarela, parmesão, arroz, fritas, farofa e salada.', array['Alcatra empanada', 'Molho de tomate', 'Muçarela', 'Parmesão', 'Arroz', 'Fritas', 'Farofa', 'Salada']::text[], 39.9, true,
  null, 2, '/images/produtos/e3db4528892bd119d8e1f0ad442c3dd7.webp', 'Alcatra à parmegiana', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 440)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('isca-carne-acebolada', 'refeicoes', 'Refeição Isca de Carne Acebolada', 'Refeição com isca de carne acebolada.', '{}'::text[], 24.9, true,
  null, null, '/images/produtos/ce93ea90de020f15e7799c31c5891f73.webp', 'Refeição isca de carne acebolada', false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 450)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('strogonoff-carne', 'refeicoes', 'Refeição Strogonoff de Carne Especial', 'Refeição com strogonoff de carne.', '{}'::text[], 32.9, true,
  null, null, '/images/produtos/747de9c2c98dda10050d8d8381495e70.webp', 'Refeição strogonoff de carne', false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 460)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('fritas-p', 'porcoes', 'Porção de Fritas Crocantes P', '130g de batata frita crocante.', '{}'::text[], 11.9, true,
  null, null, '/images/produtos/b72a54dd5448c716655a99c7648aef93.webp', 'Porção pequena de fritas', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 470)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('fritas-g', 'porcoes', 'Porção de Fritas Crocantes G', '260g de batata frita crocante.', '{}'::text[], 21.9, true,
  null, null, '/images/produtos/4c94b176b6383631b5f009aa4784fe34.webp', 'Porção grande de fritas', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 480)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('onion-rings', 'porcoes', 'Porção Onion Rings', 'Anéis de cebola empanados.', '{}'::text[], 22.9, true,
  null, null, '/images/produtos/0d7998d21941050772bfc989c49362a7.webp', 'Porção de onion rings', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 490)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('juntinho', 'porcoes', 'Porção Juntinho — Batata e Frango Empanado', 'Batata frita e frango empanado na mesma porção.', '{}'::text[], 24.9, true,
  null, null, '/images/produtos/c65fb241e79bd54bc0198d470a9059b8.webp', 'Porção de batata e frango empanado', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 500)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('tiras-frango-empanado', 'porcoes', 'Porção de Tiras de Frango Empanado', 'Tiras de frango empanado, acompanha molho da casa.', '{}'::text[], 26.9, true,
  null, null, '/images/produtos/a9f9b8cbe02fa899eaacbe9dc50078e1.webp', 'Porção de tiras de frango empanado', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 510)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('molho-maionese-verde', 'molhos', 'Maionese verde', 'Molho da casa (porção extra).', '{}'::text[], 3, false,
  null, null, '/images/produtos/04b30d423e86cff0c89579d4e5da06e6.webp', 'Molho Maionese verde', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 520)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('molho-mordinese', 'molhos', 'Mordinese', 'Molho da casa (porção extra).', '{}'::text[], 3, false,
  null, null, '/images/produtos/46a6f85d87c1e11d35c00ac537463ada.webp', 'Molho Mordinese', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 530)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('molho-barbecue', 'molhos', 'Barbecue', 'Molho da casa (porção extra).', '{}'::text[], 3, false,
  null, null, '/images/produtos/c5e5ee60af42498c46cc6d8d4e4770ec.webp', 'Molho Barbecue', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 540)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('molho-ketchup', 'molhos', 'Ketchup', 'Molho da casa (porção extra).', '{}'::text[], 3, false,
  null, null, '/images/produtos/15a1e53ebc400052661235d275a06078.webp', 'Molho Ketchup', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 550)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('molho-mostarda', 'molhos', 'Mostarda', 'Molho da casa (porção extra).', '{}'::text[], 3, false,
  null, null, '/images/produtos/a262c5d1b80df86b970684ddb8db97fc.webp', 'Molho Mostarda', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 560)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('molho-baconese', 'molhos', 'Baconese', 'Molho da casa (porção extra).', '{}'::text[], 3, false,
  null, null, null, null, false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 570)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-guaravita', 'bebidas', 'Guaravita', '', '{}'::text[], 3.5, false,
  null, null, '/images/produtos/8fefcbc94ebbaee7d369b7134c6cd354.webp', 'Guaravita', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 580)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-agua-gas', 'bebidas', 'Água com gás 500ml', '', '{}'::text[], 3.5, false,
  null, null, '/images/produtos/49db2f85243ce0cd240a21ebfdc62829.webp', 'Água com gás 500ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 590)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-coca-350', 'bebidas', 'Coca-Cola 350ml', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/f91e7e995316c5475bc390af14ace66f.webp', 'Coca-Cola 350ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 600)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-coca-zero-350', 'bebidas', 'Coca-Cola Zero 350ml', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/8b45ec526f37695035ba3eb31ce4028b.webp', 'Coca-Cola Zero 350ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 610)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-guarana', 'bebidas', 'Guaraná Antarctica', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/a750aa5e5eaa3e5e3ad3b8840f9b52ad.webp', 'Guaraná Antarctica', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 620)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-guarana-zero', 'bebidas', 'Guaraná Antarctica Zero 350ml', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/db337a9a173589082315d2341eeabc7b.webp', 'Guaraná Antarctica Zero 350ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 630)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-sprite', 'bebidas', 'Sprite Original 350ml', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/d24ac7dc9a6be3b017b072857d102b06.webp', 'Sprite Original 350ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 640)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-fanta-laranja', 'bebidas', 'Fanta Laranja', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/d540ffbe8d9fe1626475628cafc00e8c.webp', 'Fanta Laranja', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 650)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-fanta-uva', 'bebidas', 'Fanta Uva 350ml', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/a570cdbe20b29bf9e58c11e1c4a4006f.webp', 'Fanta Uva 350ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 660)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-schweppes', 'bebidas', 'Schweppes 350ml', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/60f061cf48abba8dfe166fec6d2cb96a.webp', 'Schweppes 350ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 670)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-mate-leao', 'bebidas', 'Mate Leão Ice Tea Pêssego (garrafa)', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/55fb5bf5c3cab94752b8cd78ae4c2e55.webp', 'Mate Leão Ice Tea Pêssego (garrafa)', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 680)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-del-valle-pessego', 'bebidas', 'Del Valle Pêssego 290ml', '', '{}'::text[], 6.99, false,
  null, null, '/images/produtos/d724765fc0c3387ec95588fa6e8b9e88.webp', 'Del Valle Pêssego 290ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 690)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-del-valle-uva', 'bebidas', 'Del Valle Uva 290ml', '', '{}'::text[], 6.99, false,
  null, null, '/images/produtos/e62eb99a27725f44c69180c20a9a0d94.webp', 'Del Valle Uva 290ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 700)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-h2o', 'bebidas', 'H2O', '', '{}'::text[], 8, false,
  null, null, '/images/produtos/0c9abd1caa0486dc5f8eae60c2dc1153.webp', 'H2O', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 710)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-h2o-limoneto', 'bebidas', 'H2O Limoneto', '', '{}'::text[], 8, false,
  null, null, '/images/produtos/b6805816c706a072df26e178a18aae3a.webp', 'H2O Limoneto', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 720)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-coca-600', 'bebidas', 'Coca-Cola 600ml', '', '{}'::text[], 9.99, false,
  null, null, '/images/produtos/bcf72e417cfed6ff0f5e570365913e7c.webp', 'Coca-Cola 600ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 730)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-coca-zero-600', 'bebidas', 'Coca-Cola Zero 600ml', '', '{}'::text[], 9.99, false,
  null, null, '/images/produtos/77d89f580d5f2f0b354f1a6228947730.webp', 'Coca-Cola Zero 600ml', false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 740)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-coca-15', 'bebidas', 'Coca-Cola 1,5L', '', '{}'::text[], 19.9, false,
  null, null, null, null, false,
  true, true, false, '{}'::text[], null,
  '{}'::text[], false, 750)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-agua-mineral', 'bebidas', 'Água mineral 500ml', '', '{}'::text[], 3.5, false,
  null, null, '/images/produtos/e47a724165ec98206f052fe83ddcf51e.webp', 'Água mineral 500ml', false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 760)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-cha-leao-limao', 'bebidas', 'Chá Ice Tea Limão Leão 300ml', '', '{}'::text[], 6.9, false,
  null, null, '/images/produtos/f26d537a3407eae189c684c7f03d137a.webp', 'Chá Ice Tea Limão Leão 300ml', false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 770)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-budweiser', 'bebidas', 'Long neck Budweiser', '', '{}'::text[], 9.9, false,
  null, null, '/images/produtos/967e56c94602d770a3e835b7e1263bfe.webp', 'Long neck Budweiser', false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 780)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-heineken', 'bebidas', 'Long neck Heineken', '', '{}'::text[], 10.9, false,
  null, null, '/images/produtos/326d54076910860d5c6b63a9f2306ff7.webp', 'Long neck Heineken', false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 790)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-corona', 'bebidas', 'Long neck Corona 330ml', '', '{}'::text[], 10.9, false,
  null, null, null, null, false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 800)
on conflict (id) do nothing;
insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values ('bebida-cerpa', 'bebidas', 'Long neck Cerpa Export 350ml', '', '{}'::text[], 10.9, false,
  null, null, null, null, false,
  true, false, false, '{}'::text[], null,
  '{}'::text[], false, 810)
on conflict (id) do nothing;
commit;
