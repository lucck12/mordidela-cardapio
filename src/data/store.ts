/**
 * Dados da loja usados pelo site.
 *
 * Com o Supabase configurado, tudo aqui é substituído pelas configurações
 * salvas no painel (/admin > Configurações). Sem ele, valem os dados de
 * `static/store.ts` (modo antigo: pedido só pelo WhatsApp).
 */
import { store as staticStore, type DayHours, type PaymentMethod } from './static/store'

export type { DayHours, PaymentMethod }

export type OpenMode = 'auto' | 'open' | 'closed'

type StaticStore = typeof staticStore

export type Store = StaticStore & {
  /** auto = segue o horário; open/closed = forçado pelo painel. */
  openMode: OpenMode
  /** false = não aceita pedidos com a loja fechada. */
  acceptOrdersWhenClosed: boolean
  closedMessage: string
  prepTime: { min: number | null; max: number | null }
  /** true = pedidos vão para o banco e aparecem no painel. */
  onlineOrders: boolean
}

export const store: Store = {
  ...structuredClone(staticStore),
  openMode: 'auto',
  // Modo antigo (só WhatsApp): o pedido podia ser enviado fora do horário.
  acceptOrdersWhenClosed: true,
  closedMessage: '',
  prepTime: { min: null, max: null },
  onlineOrders: false,
}

const compute = () => {
  const full = `${store.address.street}, ${store.address.district}, ${store.address.city} - ${store.address.state}`
  return {
    full,
    search: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.fullName}, ${full}`)}`,
    embed: `https://www.google.com/maps?q=${encodeURIComponent(full)}&output=embed`,
  }
}

// `export let`: quem importa sempre enxerga o valor atual (ligação viva do ES Modules).
export let fullAddress = compute().full
export let mapsSearchUrl = compute().search
export let mapsEmbedUrl = compute().embed

/** Aplica as configurações vindas do banco. */
export function applyStore(patch: Partial<Store>) {
  Object.assign(store, patch)
  store.fullName = `${store.name}${store.complement ? ` ${store.complement}` : ''}`
  const c = compute()
  fullAddress = c.full
  mapsSearchUrl = c.search
  mapsEmbedUrl = c.embed
}
