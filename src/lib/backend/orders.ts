import { linkTo } from '../appPath'
import { load, save } from '../storage'
import type { ResolvedLine } from '../pricing'
import { cleanText, LIMITS, onlyDigits, parseMoney } from '../format'
import type { CheckoutData } from '../whatsapp'
import { requireSupabase } from '../supabase'
import type { PlaceOrderResult } from './types'

/** Envia o pedido ao banco. Os preços são recalculados no servidor. */
export async function placeOrder(lines: ResolvedLine[], data: CheckoutData, clientRequestId: string): Promise<PlaceOrderResult> {
  const isDelivery = data.fulfillment === 'entrega'
  const change = data.needsChange && data.changeFor ? parseMoney(data.changeFor) : NaN
  const payload = {
    client_request_id: clientRequestId,
    customer: { name: cleanText(data.name, LIMITS.name), phone: onlyDigits(data.phone).slice(0, 11) },
    fulfillment: data.fulfillment,
    address: isDelivery
      ? {
          street: cleanText(data.street, LIMITS.street),
          number: cleanText(data.number, LIMITS.number),
          district: cleanText(data.district, LIMITS.district),
          complement: cleanText(data.complement, LIMITS.complement),
          reference: cleanText(data.reference, LIMITS.reference),
        }
      : null,
    payment_method_id: data.paymentId || null,
    change_for: Number.isFinite(change) ? change : null,
    notes: cleanText(data.notes, LIMITS.notes, true),
    items: lines.map((l) => ({
      product_id: l.productId,
      qty: l.qty,
      selections: l.selections,
      removed: l.removed,
      notes: cleanText(l.notes, LIMITS.itemNotes, true),
    })).slice(0, 50),
  }
  const { data: result, error } = await requireSupabase().rpc('place_order', { p: payload })
  if (error) throw error
  const r = result as PlaceOrderResult
  rememberOrder(r)
  return r
}

export const newRequestId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
      })

// ---- últimos pedidos deste aparelho (para o cliente voltar ao acompanhamento) ----
const KEY = 'mordidela:orders:v1'
export interface RememberedOrder {
  number: number
  token: string
  at: string
}
export const rememberedOrders = () => load<RememberedOrder[]>(KEY, []).filter((o) => o && o.token)
function rememberOrder(r: PlaceOrderResult) {
  const list = rememberedOrders().filter((o) => o.token !== r.tracking_token)
  save(KEY, [{ number: r.number, token: r.tracking_token, at: new Date().toISOString() }, ...list].slice(0, 5))
}
export const trackingPath = (token: string) => linkTo(`/pedido/${token}`)
