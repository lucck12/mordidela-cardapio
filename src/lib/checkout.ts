import { store } from '../data/store'
import { cleanText, LIMITS, onlyDigits, parseMoney } from './format'
import type { CheckoutData } from './whatsapp'

export type CheckoutErrors = Partial<Record<keyof CheckoutData, string>>

export const emptyCheckout = (): CheckoutData => ({
  name: '',
  phone: '',
  fulfillment: store.delivery.available ? 'entrega' : 'retirada',
  street: '',
  number: '',
  district: '',
  complement: '',
  reference: '',
  paymentId: '',
  needsChange: false,
  changeFor: '',
  notes: '',
})

/** Valida os dados do checkout. `total` é usado para conferir o troco. */
export function validateCheckout(d: CheckoutData, total: number): CheckoutErrors {
  const e: CheckoutErrors = {}
  const name = cleanText(d.name, 1000)
  if (name.length < 2 || !/\p{L}/u.test(name)) e.name = 'Informe seu nome.'
  else if (name.length > LIMITS.name) e.name = `Use no máximo ${LIMITS.name} letras.`

  const phone = onlyDigits(d.phone)
  if (d.fulfillment === 'entrega' && !phone) e.phone = 'Informe um telefone para contato na entrega.'
  else if (phone && (phone.length < 10 || phone.length > 11)) e.phone = 'Telefone inválido. Use DDD + número.'

  if (d.fulfillment === 'entrega') {
    if (!d.street.trim()) e.street = 'Informe a rua.'
    if (!d.number.trim()) e.number = 'Informe o número (ou "s/n").'
    else if (d.number.trim().length > LIMITS.number) e.number = 'Número muito longo.'
    if (!d.district.trim()) e.district = 'Informe o bairro.'
  }

  if (store.paymentMethods.length && !d.paymentId) e.paymentId = 'Escolha a forma de pagamento.'

  const method = store.paymentMethods.find((p) => p.id === d.paymentId)
  if (method?.acceptsChange && d.needsChange) {
    const v = parseMoney(d.changeFor)
    if (!d.changeFor.trim() || Number.isNaN(v)) e.changeFor = 'Informe para quanto precisa de troco.'
    else if (v <= total) e.changeFor = `O valor precisa ser maior que o total do pedido.`
    else if (v > LIMITS.changeFor) e.changeFor = 'Valor de troco muito alto.'
  }
  return e
}
