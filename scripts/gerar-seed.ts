/**
 * Gera supabase/seed.sql a partir do cardápio e dos dados da loja que estavam
 * no código (src/data/menu.ts e src/data/store.ts), para importar no banco.
 *
 *   node --experimental-strip-types scripts/gerar-seed.ts
 */
import { writeFileSync } from 'node:fs'
import { categories, products } from '../src/data/static/menu.ts'
import { store } from '../src/data/static/store.ts'

const q = (v: unknown): string => {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return `'${String(v).replace(/'/g, "''")}'`
}
const arr = (a?: string[]) => (a && a.length ? `array[${a.map(q).join(', ')}]::text[]` : `'{}'::text[]`)
const json = (v: unknown) => `${q(JSON.stringify(v))}::jsonb`

const out: string[] = []
out.push('-- Gerado por scripts/gerar-seed.ts a partir do cardápio que estava no código.')
out.push('-- Rode depois da migração. Pode rodar de novo: atualiza sem duplicar.')
out.push('begin;')

out.push(`insert into public.store_settings (id, name, complement, whatsapp_number, whatsapp_display, instagram_handle, instagram_url,
  address_street, address_district, address_city, address_state, address_postal_code, timezone, hours,
  delivery_enabled, pickup_enabled, delivery_regions, delivery_fee, min_order, payment_methods)
values (1, ${q(store.name)}, ${q(store.complement)}, ${q(store.whatsapp.number)}, ${q(store.whatsapp.display)},
  ${q(store.instagram.handle)}, ${q(store.instagram.url)}, ${q(store.address.street)}, ${q(store.address.district)},
  ${q(store.address.city)}, ${q(store.address.state)}, ${q(store.address.postalCode)}, ${q(store.timezone)},
  ${json(store.hours.map(({ day, open, close }) => ({ day, open, close })))},
  ${q(store.delivery.available)}, ${q(store.delivery.pickupAvailable)}, ${arr(store.delivery.regions)},
  ${q(store.delivery.fee)}, ${q(store.delivery.minimumOrder)}, ${json(store.paymentMethods)})
on conflict (id) do nothing;`)

categories.forEach((c, i) => {
  out.push(`insert into public.categories (id, name, tagline, sort) values (${q(c.id)}, ${q(c.name)}, ${q(c.tagline ?? null)}, ${i * 10})
on conflict (id) do update set name = excluded.name, tagline = excluded.tagline, sort = excluded.sort;`)
})

products.forEach((p, i) => {
  if (p.optionGroups?.length) throw new Error(`Produto ${p.id} tem optionGroups: importar manualmente`)
  out.push(`insert into public.products (id, category_id, name, description, ingredients, price, price_from, original_price, serves,
  image_url, image_alt, featured, active, available, is_combo, combo_items, promo_conditions, removable_ingredients, provisional, sort)
values (${q(p.id)}, ${q(p.categoryId)}, ${q(p.name)}, ${q(p.description)}, ${arr(p.ingredients)}, ${q(p.price)}, ${q(!!p.priceFrom)},
  ${q(p.originalPrice ?? null)}, ${q(p.serves ?? null)}, ${q(p.image?.src ?? null)}, ${q(p.image?.alt ?? null)}, ${q(!!p.featured)},
  true, ${q(p.available)}, ${q(!!p.comboItems?.length)}, ${arr(p.comboItems)}, ${q(p.promoConditions ?? null)},
  ${arr(p.removableIngredients)}, ${q(!!p.provisional)}, ${i * 10})
on conflict (id) do nothing;`)
})

out.push('commit;')
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), out.join('\n') + '\n')
console.log(`seed.sql: ${categories.length} categorias, ${products.length} produtos`)
