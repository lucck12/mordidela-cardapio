/**
 * Carrega cardápio e configurações do Supabase para o site público e
 * mantém tudo atualizado em tempo real (produto desativado no painel some
 * do cardápio sem o cliente precisar recarregar).
 */
import { useSyncExternalStore } from 'react'
import { applyCatalog } from '../../data/menu'
import { applyStore, store, type Store } from '../../data/store'
import type { Category, OptionGroup, Product } from '../../types/menu'
import { supabase } from '../supabase'
import { num, numOrNull, type CategoryRow, type OptionGroupRow, type OptionRow, type ProductOptionGroupRow, type ProductRow, type StoreSettingsRow } from './types'

// ---- versão do catálogo: componentes re-renderizam quando muda ----
let version = 0
const listeners = new Set<() => void>()
const bump = () => {
  version++
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useCatalogVersion = () => useSyncExternalStore(subscribe, () => version)

const DAY_LABELS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']

export function settingsToStore(s: StoreSettingsRow): Partial<Store> {
  const byDay = new Map(s.hours.map((h) => [h.day, h]))
  const prep =
    s.prep_time_min && s.prep_time_max && s.prep_time_min !== s.prep_time_max
      ? `${s.prep_time_min} a ${s.prep_time_max} min`
      : s.prep_time_min || s.prep_time_max
        ? `${s.prep_time_min ?? s.prep_time_max} min`
        : null
  return {
    name: s.name,
    complement: s.complement,
    whatsapp: { number: s.whatsapp_number, display: s.whatsapp_display, confirmed: true },
    instagram: { handle: s.instagram_handle, url: safeUrl(s.instagram_url) ?? store.instagram.url },
    address: {
      ...store.address,
      street: s.address_street,
      district: s.address_district,
      city: s.address_city,
      state: s.address_state,
      postalCode: s.address_postal_code,
    },
    timezone: s.timezone,
    // segunda primeiro, como no site
    hours: [1, 2, 3, 4, 5, 6, 0].map((day) => ({
      day,
      label: DAY_LABELS[day],
      open: byDay.get(day)?.open ?? null,
      close: byDay.get(day)?.close ?? null,
    })),
    delivery: {
      ...store.delivery,
      available: s.delivery_enabled,
      pickupAvailable: s.pickup_enabled,
      regions: s.delivery_regions.length ? s.delivery_regions : store.delivery.regions,
      fee: numOrNull(s.delivery_fee),
      minimumOrder: numOrNull(s.min_order),
      estimatedTime: prep,
    },
    paymentMethods: s.payment_methods ?? [],
    openMode: s.open_mode,
    acceptOrdersWhenClosed: s.accept_orders_when_closed,
    closedMessage: s.closed_message,
    prepTime: { min: s.prep_time_min, max: s.prep_time_max },
    onlineOrders: true,
  }
}

export function rowsToCatalog(
  cats: CategoryRow[],
  prods: ProductRow[],
  groups: OptionGroupRow[],
  options: OptionRow[],
  links: ProductOptionGroupRow[],
): { categories: Category[]; products: Product[] } {
  const activeCats = cats.filter((c) => c.active).sort((a, b) => a.sort - b.sort)
  const catIds = new Set(activeCats.map((c) => c.id))
  const groupById = new Map<string, OptionGroup>()
  for (const g of [...groups].sort((a, b) => a.sort - b.sort)) {
    groupById.set(g.id, {
      id: g.id,
      name: g.name,
      type: g.type,
      required: g.required,
      max: g.max_select ?? undefined,
      options: options
        .filter((o) => o.group_id === g.id && o.available)
        .sort((a, b) => a.sort - b.sort)
        .map((o) => ({ id: o.id, name: o.name, price: num(o.price) })),
    })
  }
  const catOrder = new Map(activeCats.map((c, i) => [c.id, i]))
  const products: Product[] = prods
    .filter((p) => p.active && catIds.has(p.category_id))
    .sort((a, b) => (catOrder.get(a.category_id)! - catOrder.get(b.category_id)!) || a.sort - b.sort)
    .map((p) => {
      const optionGroups = links
        .filter((l) => l.product_id === p.id)
        .sort((a, b) => a.sort - b.sort)
        .map((l) => groupById.get(l.group_id))
        .filter((g): g is OptionGroup => !!g && g.options.length > 0)
      return {
        id: p.id,
        categoryId: p.category_id,
        name: p.name,
        description: p.description,
        ingredients: p.ingredients ?? [],
        price: num(p.price),
        priceFrom: p.price_from,
        originalPrice: numOrNull(p.original_price) ?? undefined,
        serves: p.serves ?? undefined,
        image: safeUrl(p.image_url) ? { src: p.image_url!, alt: p.image_alt || p.name } : undefined,
        featured: p.featured,
        available: p.available,
        optionGroups: optionGroups.length ? optionGroups : undefined,
        removableIngredients: p.removable_ingredients?.length ? p.removable_ingredients : undefined,
        comboItems: p.combo_items?.length ? p.combo_items : undefined,
        isCombo: p.is_combo,
        promoConditions: p.promo_conditions ?? undefined,
        provisional: p.provisional,
      }
    })
  return {
    categories: activeCats.map((c) => ({ id: c.id, name: c.name, tagline: c.tagline ?? undefined })),
    products,
  }
}

export async function loadPublicData(): Promise<void> {
  if (!supabase) return
  const [settings, cats, prods, groups, opts, links] = await Promise.all([
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('categories').select('*'),
    supabase.from('products').select('*'),
    supabase.from('option_groups').select('*'),
    supabase.from('options').select('*'),
    supabase.from('product_option_groups').select('*'),
  ])
  const err = settings.error || cats.error || prods.error || groups.error || opts.error || links.error
  if (err) throw err
  if (settings.data) applyStore(settingsToStore(settings.data as StoreSettingsRow))
  const catalog = rowsToCatalog(
    cats.data as CategoryRow[],
    prods.data as ProductRow[],
    groups.data as OptionGroupRow[],
    opts.data as OptionRow[],
    links.data as ProductOptionGroupRow[],
  )
  applyCatalog(catalog.categories, catalog.products)
  bump()
}

let started = false
/** Escuta mudanças do cardápio/loja e recarrega (com pequena espera para agrupar várias mudanças). */
export function startPublicRealtime() {
  if (!supabase || started) return
  started = true
  let timer: number | undefined
  const reload = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => loadPublicData().catch(() => {}), 400)
  }
  const ch = supabase.channel('cardapio-publico')
  for (const table of ['store_settings', 'categories', 'products', 'options', 'option_groups', 'product_option_groups']) {
    ch.on('postgres_changes', { event: '*', schema: 'public', table }, reload)
  }
  ch.subscribe()
  // rede de segurança: ao voltar para a aba, confere se algo mudou
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') reload()
  })
}

/** Só aceita links https:// ou caminhos do próprio site ("/images/..."). Bloqueia javascript:, data: etc. */
function safeUrl(u: string | null | undefined): string | null {
  if (!u) return null
  if (/^\/(?!\/)[A-Za-z0-9/_.%~+-]+$/.test(u)) return u
  try {
    const url = new URL(u)
    return url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}
