/** Linhas do banco (snake_case, como o Supabase devolve). */
import type { DayHours, OpenMode, PaymentMethod } from '../../data/store'

export type OrderStatus = 'novo' | 'confirmado' | 'em_preparo' | 'pronto' | 'em_entrega' | 'concluido' | 'cancelado'
export type FulfillmentType = 'entrega' | 'retirada'

export interface StoreSettingsRow {
  id: number
  name: string
  complement: string
  whatsapp_number: string
  whatsapp_display: string
  phone_display: string
  instagram_handle: string
  instagram_url: string
  address_street: string
  address_district: string
  address_city: string
  address_state: string
  address_postal_code: string | null
  timezone: string
  hours: Pick<DayHours, 'day' | 'open' | 'close'>[]
  open_mode: OpenMode
  closed_message: string
  accept_orders_when_closed: boolean
  prep_time_min: number | null
  prep_time_max: number | null
  delivery_enabled: boolean
  pickup_enabled: boolean
  delivery_regions: string[]
  delivery_fee: number | null
  min_order: number | null
  payment_methods: PaymentMethod[]
  late_after_minutes: number
  updated_at: string
}

export interface CategoryRow {
  id: string
  name: string
  tagline: string | null
  sort: number
  active: boolean
}

export interface ProductRow {
  id: string
  category_id: string
  name: string
  description: string
  ingredients: string[]
  price: number
  price_from: boolean
  original_price: number | null
  serves: number | null
  image_url: string | null
  image_alt: string | null
  featured: boolean
  active: boolean
  available: boolean
  is_combo: boolean
  combo_items: string[]
  promo_conditions: string | null
  removable_ingredients: string[]
  provisional: boolean
  sort: number
  updated_at?: string
}

export interface OptionGroupRow {
  id: string
  name: string
  type: 'single' | 'multiple'
  required: boolean
  max_select: number | null
  sort: number
}

export interface OptionRow {
  id: string
  group_id: string
  name: string
  price: number
  available: boolean
  sort: number
}

export interface ProductOptionGroupRow {
  product_id: string
  group_id: string
  sort: number
}

export interface OrderAddress {
  street: string
  number: string
  district: string
  complement?: string
  reference?: string
}

export interface OrderRow {
  id: string
  number: number
  tracking_token: string
  customer_id: string | null
  customer_name: string
  customer_phone: string | null
  fulfillment: FulfillmentType
  address: OrderAddress | null
  payment_method_id: string | null
  payment_method_name: string | null
  change_for: number | null
  notes: string | null
  subtotal: number
  delivery_fee: number | null
  delivery_fee_pending: boolean
  total: number
  has_price_from: boolean
  status: OrderStatus
  cancel_reason: string | null
  created_at: string
  updated_at: string
  confirmed_at: string | null
  preparing_at: string | null
  ready_at: string | null
  dispatched_at: string | null
  completed_at: string | null
  cancelled_at: string | null
}

export interface OrderItemRow {
  id: number
  order_id: string
  product_id: string | null
  product_name: string
  category_id: string | null
  category_name: string | null
  unit_price: number
  qty: number
  total: number
  price_from: boolean
  options: { group: string; name: string; price: number }[]
  removed: string[]
  notes: string | null
}

export interface StatusHistoryRow {
  id: number
  order_id: string
  from_status: OrderStatus | null
  to_status: OrderStatus
  changed_by: string | null
  changed_by_name: string | null
  note: string | null
  created_at: string
}

export interface PlaceOrderResult {
  id: string
  number: number
  tracking_token: string
  total: number
  subtotal: number
  delivery_fee: number | null
  delivery_fee_pending: boolean
  status: OrderStatus
}

/** Postgres numeric chega como string em alguns casos: normaliza. */
export const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v ?? 0))
export const numOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v))
