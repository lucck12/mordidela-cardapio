/**
 * Central de pedidos em tempo real.
 *
 * - Carrega os pedidos de hoje + todos os que ainda estão em andamento.
 * - Escuta o Supabase Realtime: pedido novo e mudança de status aparecem sem recarregar.
 * - Cada pedido é guardado por id (Map), então eventos repetidos não duplicam nada.
 * - Atualização só é aplicada se for mais nova (updated_at), evitando voltar a um estado antigo.
 * - Rede de segurança: recarrega a cada 60 s, ao voltar para a aba e ao reconectar.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { OrderItemRow, OrderRow, OrderStatus, StatusHistoryRow, StoreSettingsRow } from '../../lib/backend/types'
import { ClientError, friendlyError, requireSupabase } from '../../lib/supabase'
import { load, save } from '../../lib/storage'
import { playNewOrderSound } from '../sound'
import { ACTIVE } from '../status'

export type OrderWithItems = OrderRow & { order_items: OrderItemRow[] }
export type LiveStatus = 'connecting' | 'live' | 'offline'

interface Ctx {
  orders: OrderWithItems[]
  byId: Map<string, OrderWithItems>
  loading: boolean
  error: string
  live: LiveStatus
  settings: StoreSettingsRow | null
  setSettings: (s: StoreSettingsRow) => void
  /** Pedidos novos que o administrador ainda não abriu. */
  unseen: Set<string>
  markSeen: (id: string) => void
  soundOn: boolean
  setSoundOn: (v: boolean) => void
  refresh: () => Promise<void>
  fetchOne: (id: string) => Promise<OrderWithItems | null>
  updateStatus: (o: OrderRow, to: OrderStatus, reason?: string) => Promise<OrderWithItems>
  /** Último histórico recebido em tempo real (o detalhe do pedido escuta isto). */
  lastHistory: StatusHistoryRow | null
  /** Contador que muda a cada alteração (para relatórios/listas recarregarem). */
  changeTick: number
  onNewOrder: (fn: (o: OrderWithItems) => void) => () => void
}

const OrdersCtx = createContext<Ctx | null>(null)
export const useOrders = () => {
  const c = useContext(OrdersCtx)
  if (!c) throw new Error('useOrders fora de OrdersProvider')
  return c
}

const SELECT = '*, order_items(*)'
const SOUND_KEY = 'mordidela:admin:sound'

function startOfToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const newer = (a: OrderRow, b: OrderRow) => new Date(a.updated_at).getTime() >= new Date(b.updated_at).getTime()

export function OrdersProvider({ children }: { children: ReactNode }) {
  const sb = requireSupabase()
  const [map, setMap] = useState<Map<string, OrderWithItems>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [live, setLive] = useState<LiveStatus>('connecting')
  const [settings, setSettings] = useState<StoreSettingsRow | null>(null)
  const [unseen, setUnseen] = useState<Set<string>>(new Set())
  const [soundOn, setSoundOnState] = useState(() => load<boolean>(SOUND_KEY, true))
  const [lastHistory, setLastHistory] = useState<StatusHistoryRow | null>(null)
  const [changeTick, setChangeTick] = useState(0)

  const known = useRef<Set<string>>(new Set())
  const loadedOnce = useRef(false)
  const soundRef = useRef(soundOn)
  soundRef.current = soundOn
  const newListeners = useRef(new Set<(o: OrderWithItems) => void>())

  const setSoundOn = (v: boolean) => {
    setSoundOnState(v)
    save(SOUND_KEY, v)
  }

  const announce = useCallback((o: OrderWithItems) => {
    setUnseen((s) => new Set(s).add(o.id))
    if (soundRef.current) playNewOrderSound()
    newListeners.current.forEach((fn) => fn(o))
  }, [])

  /** Insere/atualiza pedidos no mapa, respeitando a versão mais nova. */
  const upsert = useCallback(
    (rows: OrderWithItems[], { notify }: { notify: boolean }) => {
      const fresh: OrderWithItems[] = []
      setMap((prev) => {
        const next = new Map(prev)
        for (const r of rows) {
          const cur = next.get(r.id)
          if (!cur || newer(r, cur)) next.set(r.id, { ...r, order_items: r.order_items ?? cur?.order_items ?? [] })
        }
        return next
      })
      for (const r of rows) {
        if (!known.current.has(r.id)) {
          known.current.add(r.id)
          if (notify && r.status === 'novo') fresh.push(r)
        }
      }
      fresh.forEach(announce)
      if (rows.length) setChangeTick((t) => t + 1)
    },
    [announce],
  )

  const refresh = useCallback(async () => {
    const { data, error: e } = await sb
      .from('orders')
      .select(SELECT)
      .or(`created_at.gte.${startOfToday()},status.in.(${ACTIVE.join(',')})`)
      .order('created_at', { ascending: false })
      .limit(500)
    if (e) {
      setError(friendlyError(e, 'Não foi possível carregar os pedidos.'))
      setLoading(false)
      return
    }
    const rows = (data ?? []) as OrderWithItems[]
    // remove do quadro o que saiu do recorte (ex.: concluídos de ontem após a meia-noite)
    setMap((prev) => {
      const ids = new Set(rows.map((r) => r.id))
      const next = new Map(prev)
      for (const id of next.keys()) if (!ids.has(id)) next.delete(id)
      return next
    })
    upsert(rows, { notify: loadedOnce.current })
    if (!loadedOnce.current) {
      // pedidos novos já existentes ao abrir o painel ficam destacados (sem tocar som)
      setUnseen(new Set(rows.filter((r) => r.status === 'novo').map((r) => r.id)))
    }
    loadedOnce.current = true
    setError('')
    setLoading(false)
  }, [sb, upsert])

  const fetchOne = useCallback(
    async (id: string) => {
      const { data, error: e } = await sb.from('orders').select(SELECT).eq('id', id).maybeSingle()
      if (e || !data) return null
      return data as OrderWithItems
    },
    [sb],
  )

  const loadSettings = useCallback(async () => {
    const { data } = await sb.from('store_settings').select('*').eq('id', 1).maybeSingle()
    if (data) setSettings(data as StoreSettingsRow)
  }, [sb])

  // carga inicial + tempo real
  useEffect(() => {
    refresh()
    loadSettings()
    let wasLive = false
    const channel = sb
      .channel('painel-pedidos')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, async (payload) => {
        const id = (payload.new as OrderRow).id
        // os itens são gravados na mesma transação: busca o pedido completo
        const full = await fetchOne(id)
        if (full) upsert([full], { notify: true })
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, (payload) => {
        const row = payload.new as OrderRow
        setMap((prev) => {
          const cur = prev.get(row.id)
          if (cur && !newer(row, cur)) return prev
          const next = new Map(prev)
          next.set(row.id, { ...(cur ?? ({ order_items: [] } as unknown as OrderWithItems)), ...row })
          return next
        })
        if (row.status !== 'novo') setUnseen((s) => (s.has(row.id) ? new Set([...s].filter((x) => x !== row.id)) : s))
        setChangeTick((t) => t + 1)
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_status_history' }, (payload) => {
        setLastHistory(payload.new as StatusHistoryRow)
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'store_settings' }, (payload) => {
        setSettings(payload.new as StoreSettingsRow)
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setLive('live')
          if (wasLive) refresh() // reconectou: busca o que pode ter chegado no intervalo
          wasLive = true
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setLive('offline')
        }
      })

    const poll = window.setInterval(() => refresh(), 60_000)
    const onVis = () => document.visibilityState === 'visible' && refresh()
    const onOnline = () => refresh()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('online', onOnline)
    return () => {
      window.clearInterval(poll)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('online', onOnline)
      sb.removeChannel(channel)
    }
  }, [sb, refresh, loadSettings, fetchOne, upsert])

  // lembrete sonoro enquanto houver pedido novo sem confirmar
  const orders = useMemo(() => [...map.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)), [map])
  const pendingNew = orders.filter((o) => o.status === 'novo').length
  useEffect(() => {
    if (!pendingNew || !soundOn) return
    const t = window.setInterval(() => playNewOrderSound(), 45_000)
    return () => window.clearInterval(t)
  }, [pendingNew, soundOn])

  // título da aba pisca com a quantidade de pedidos novos
  useEffect(() => {
    const base = 'Painel · Mordidela'
    document.title = pendingNew ? `(${pendingNew}) ${pendingNew === 1 ? 'Novo pedido' : 'Novos pedidos'} · Mordidela` : base
  }, [pendingNew])

  const updateStatus = useCallback<Ctx['updateStatus']>(
    async (o, to, reason) => {
      const patch: { status: OrderStatus; cancel_reason?: string | null } = { status: to }
      if (to === 'cancelado') patch.cancel_reason = reason?.trim() || null
      // só altera se ninguém mudou o pedido antes (outro aparelho, por exemplo)
      const { data, error: e } = await sb.from('orders').update(patch).eq('id', o.id).eq('status', o.status).select(SELECT).maybeSingle()
      if (e) throw new ClientError(friendlyError(e, 'Não foi possível alterar o pedido.'))
      if (!data) {
        const cur = await fetchOne(o.id)
        if (cur) upsert([cur], { notify: false })
        throw new ClientError('Este pedido foi alterado em outro aparelho. A tela foi atualizada; confira e tente de novo.')
      }
      const row = data as OrderWithItems
      upsert([row], { notify: false })
      setUnseen((s) => new Set([...s].filter((x) => x !== o.id)))
      return row
    },
    [sb, fetchOne, upsert],
  )

  const value: Ctx = {
    orders,
    byId: map,
    loading,
    error,
    live,
    settings,
    setSettings,
    unseen,
    markSeen: (id) => setUnseen((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : s)),
    soundOn,
    setSoundOn,
    refresh,
    fetchOne,
    updateStatus,
    lastHistory,
    changeTick,
    onNewOrder: (fn) => {
      newListeners.current.add(fn)
      return () => newListeners.current.delete(fn)
    },
  }
  return <OrdersCtx.Provider value={value}>{children}</OrdersCtx.Provider>
}

/** Relógio que atualiza a cada N ms (para "há 12 min"). */
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(t)
  }, [ms])
  return now
}
