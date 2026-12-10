import { hasProvisionalMenu } from '../data/menu'
import { fullAddress, store } from '../data/store'
import { formatBRL } from './format'
import type { ResolvedLine, Totals } from './pricing'

export type Fulfillment = 'entrega' | 'retirada'

export interface CheckoutData {
  name: string
  phone: string
  fulfillment: Fulfillment
  street: string
  number: string
  district: string
  complement: string
  reference: string
  paymentId: string
  needsChange: boolean
  changeFor: string
  notes: string
}

/** Link wa.me com mensagem opcional. */
export function whatsappLink(message?: string) {
  const base = `https://wa.me/${store.whatsapp.number}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

export const defaultGreeting = `Olá, Mordidela! Gostaria de fazer um pedido.`

/** Monta a mensagem do pedido em texto organizado (formatação do WhatsApp). */
export function buildOrderMessage(lines: ResolvedLine[], totals: Totals, data: CheckoutData) {
  const out: string[] = []
  const hr = '------------------------------'

  out.push('*NOVO PEDIDO — MORDIDELA BURGER & GRILL*')
  if (hasProvisionalMenu) out.push('_(Pedido de teste: cardápio provisório)_')
  out.push('')
  out.push(`*Cliente:* ${data.name.trim()}`)
  if (data.phone.trim()) out.push(`*Telefone:* ${data.phone.trim()}`)
  out.push(hr)
  out.push('*ITENS*')

  lines.forEach((l, i) => {
    out.push(`${i + 1}. *${l.qty}x ${l.product.name}* — ${formatBRL(l.total)}`)
    if (l.qty > 1) out.push(`   (${formatBRL(l.unitPrice)} cada)`)
    for (const o of l.options) {
      out.push(`   + ${o.name}${o.price ? ` (${formatBRL(o.price)})` : ''}`)
    }
    for (const r of l.removed) out.push(`   − Sem ${r}`)
    if (l.notes.trim()) out.push(`   Obs.: ${l.notes.trim()}`)
  })

  out.push(hr)
  out.push(`*Subtotal:* ${formatBRL(totals.subtotal)}`)
  if (data.fulfillment === 'entrega') {
    out.push(
      totals.deliveryFee === null
        ? '*Taxa de entrega:* a confirmar'
        : `*Taxa de entrega:* ${formatBRL(totals.deliveryFee)}`,
    )
  }
  const pendingFee = data.fulfillment === 'entrega' && totals.deliveryFee === null
  const total = data.fulfillment === 'entrega' ? totals.total : totals.subtotal
  out.push(`*TOTAL:* ${formatBRL(total)}${pendingFee ? ' + taxa de entrega' : ''}`)
  if (lines.some((l) => l.product.priceFrom)) out.push('_Alguns itens têm preço "a partir de": aguardo a confirmação do valor final._')
  out.push(hr)

  if (data.fulfillment === 'entrega') {
    out.push('*Modalidade:* Entrega')
    const addr = [`${data.street.trim()}, ${data.number.trim()}`, data.complement.trim(), data.district.trim()]
      .filter(Boolean)
      .join(' — ')
    out.push(`*Endereço:* ${addr}`)
    if (data.reference.trim()) out.push(`*Referência:* ${data.reference.trim()}`)
  } else {
    out.push('*Modalidade:* Retirada no local')
    out.push(`(${fullAddress})`)
  }

  const payment = store.paymentMethods.find((p) => p.id === data.paymentId)
  if (payment) {
    let line = `*Pagamento:* ${payment.name}`
    if (payment.acceptsChange) {
      line += data.needsChange && data.changeFor ? ` — troco para ${data.changeFor}` : ' — sem troco'
    }
    out.push(line)
  } else {
    out.push('*Pagamento:* a combinar')
  }

  if (data.notes.trim()) out.push(`*Observações:* ${data.notes.trim()}`)
  out.push('')
  out.push('Aguardo a confirmação do pedido. Obrigado!')

  return out.join('\n')
}
