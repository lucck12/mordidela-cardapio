import type { FulfillmentType, OrderRow, OrderStatus } from '../lib/backend/types'

export const STATUS_LABEL: Record<OrderStatus, string> = {
  novo: 'Novo pedido',
  confirmado: 'Confirmado',
  em_preparo: 'Em preparação',
  pronto: 'Pronto',
  em_entrega: 'Saiu para entrega',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

/** Nome curto para colunas e filtros. */
export const STATUS_SHORT: Record<OrderStatus, string> = {
  novo: 'Novos',
  confirmado: 'Confirmados',
  em_preparo: 'Em preparação',
  pronto: 'Prontos',
  em_entrega: 'Em entrega',
  concluido: 'Concluídos',
  cancelado: 'Cancelados',
}

/** Cor de cada etapa (borda/ponto). Texto nunca usa só a cor: sempre vem com o nome. */
export const STATUS_COLOR: Record<OrderStatus, string> = {
  novo: '#FF3130',
  confirmado: '#D6A64B',
  em_preparo: '#E8741C',
  pronto: '#1F8A3A',
  em_entrega: '#2F6FDB',
  concluido: '#5C5A60',
  cancelado: '#A00012',
}

export const FLOW: OrderStatus[] = ['novo', 'confirmado', 'em_preparo', 'pronto', 'em_entrega', 'concluido']
export const ACTIVE: OrderStatus[] = ['novo', 'confirmado', 'em_preparo', 'pronto', 'em_entrega']

/** Próxima etapa e o texto do botão de ação rápida. */
export function nextStep(o: Pick<OrderRow, 'status' | 'fulfillment'>): { to: OrderStatus; label: string } | null {
  switch (o.status) {
    case 'novo':
      return { to: 'confirmado', label: 'Confirmar pedido' }
    case 'confirmado':
      return { to: 'em_preparo', label: 'Iniciar preparação' }
    case 'em_preparo':
      return { to: 'pronto', label: 'Marcar como pronto' }
    case 'pronto':
      return o.fulfillment === 'entrega'
        ? { to: 'em_entrega', label: 'Saiu para entrega' }
        : { to: 'concluido', label: 'Concluir (retirado)' }
    case 'em_entrega':
      return { to: 'concluido', label: 'Concluir (entregue)' }
    default:
      return null
  }
}

/** Etapa anterior (para desfazer um clique errado). */
export function prevStep(o: Pick<OrderRow, 'status' | 'fulfillment'>): OrderStatus | null {
  switch (o.status) {
    case 'confirmado':
      return 'novo'
    case 'em_preparo':
      return 'confirmado'
    case 'pronto':
      return 'em_preparo'
    case 'em_entrega':
      return 'pronto'
    case 'concluido':
      return o.fulfillment === 'entrega' ? 'em_entrega' : 'pronto'
    default:
      return null
  }
}

/** Todas as etapas válidas para um pedido (retirada não passa por "em entrega"). */
export const stepsFor = (f: FulfillmentType) => FLOW.filter((s) => f === 'entrega' || s !== 'em_entrega')

export const FULFILLMENT_LABEL: Record<FulfillmentType, string> = { entrega: 'Entrega', retirada: 'Retirada' }

/** Atrasado: ainda não ficou pronto depois de X minutos. */
export const isLate = (o: Pick<OrderRow, 'status' | 'created_at'>, lateAfterMin: number, now = Date.now()) =>
  ['novo', 'confirmado', 'em_preparo'].includes(o.status) && now - new Date(o.created_at).getTime() > lateAfterMin * 60_000

export function elapsed(iso: string, now = Date.now()) {
  const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000))
  if (min < 1) return 'agora'
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}h${String(min % 60).padStart(2, '0')}`
  const d = Math.floor(h / 24)
  return `${d} dia${d > 1 ? 's' : ''}`
}

/** Horários sempre no fuso da loja, mesmo se o aparelho estiver em outro fuso. */
export const TZ = 'America/Sao_Paulo'
export const timeOf = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
export const dateTimeOf = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: TZ })

export const formatPhone = (digits: string | null) => {
  if (!digits) return ''
  const d = digits.replace(/\D/g, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return d
}
export const waLink = (digits: string, text?: string) =>
  `https://wa.me/55${digits.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
