import { store } from '../data/store'

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export const formatHour = (hhmm: string) => {
  const [h, m] = hhmm.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}

/** Dia da semana e minutos atuais no fuso da loja. */
function nowInStore(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: store.timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}

export interface OpenStatus {
  open: boolean
  label: string
}

/** "Aberto agora · fecha às 23h" / "Fechado · abre terça às 17h". */
export function getOpenStatus(date = new Date()): OpenStatus {
  // Abertura/fechamento forçado pelo painel
  if (store.openMode === 'open') return { open: true, label: 'Aberto agora' }
  if (store.openMode === 'closed') return { open: false, label: store.closedMessage.trim() || 'Fechado agora' }
  const { day, minutes } = nowInStore(date)
  const byDay = new Map(store.hours.map((h) => [h.day, h]))

  // Turno de ontem que passa da meia-noite (ex.: fecha "24:30")
  const yesterday = byDay.get((day + 6) % 7)
  if (yesterday?.open && yesterday.close && toMin(yesterday.close) > 1440 && minutes < toMin(yesterday.close) - 1440) {
    return { open: true, label: `Aberto agora · fecha às ${formatHour(yesterday.close)}` }
  }

  const today = byDay.get(day)
  if (today?.open && today.close) {
    const o = toMin(today.open)
    const c = toMin(today.close)
    if (minutes >= o && minutes < c) return { open: true, label: `Aberto agora · fecha às ${formatHour(today.close)}` }
    if (minutes < o) return { open: false, label: `Fechado agora · abre hoje às ${formatHour(today.open)}` }
  }

  for (let i = 1; i <= 7; i++) {
    const next = byDay.get((day + i) % 7)
    if (next?.open) {
      const when = i === 1 ? 'amanhã' : next.label.toLowerCase().replace('-feira', '')
      return { open: false, label: `Fechado agora · abre ${when} às ${formatHour(next.open)}` }
    }
  }
  return { open: false, label: 'Fechado' }
}

/** Dia atual (0-6) no fuso da loja, para destacar na tabela de horários. */
export const storeToday = () => nowInStore().day

/** O cardápio aceita pedidos agora? (loja aberta, ou configurada para aceitar fora do horário) */
export const canOrderNow = (date = new Date()) => store.acceptOrdersWhenClosed || getOpenStatus(date).open
