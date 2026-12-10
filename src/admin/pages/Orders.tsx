import { AlarmClock, Bike, ChevronLeft, ChevronRight, Columns3, Inbox, List, Search, Store } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { FulfillmentType, OrderStatus } from '../../lib/backend/types'
import { formatBRL } from '../../lib/format'
import { load, save } from '../../lib/storage'
import { friendlyError, requireSupabase } from '../../lib/supabase'
import { useStatusActions } from '../orders/OrderDetail'
import { useNow, useOrders, type OrderWithItems } from '../orders/OrdersProvider'
import { useOrderSelection } from '../orders/selection'
import { FULFILLMENT_LABEL, STATUS_COLOR, STATUS_LABEL, STATUS_SHORT, dateTimeOf, elapsed, formatPhone, isLate, nextStep, timeOf } from '../status'
import { Button, Card, EmptyState, ErrorState, Spinner, StatusPill, inputCls } from '../ui'

type View = 'kanban' | 'lista'
const VIEW_KEY = 'mordidela:admin:orders-view'

export function OrdersPage() {
  const [view, setViewState] = useState<View>(() => load<View>(VIEW_KEY, 'kanban'))
  const setView = (v: View) => {
    setViewState(v)
    save(VIEW_KEY, v)
  }
  return (
    <div>
      <div className="mb-4 inline-flex rounded-lg border border-black/10 bg-white p-1" role="tablist" aria-label="Modo de visualização">
        {(
          [
            ['kanban', 'Etapas', Columns3],
            ['lista', 'Lista e busca', List],
          ] as const
        ).map(([v, label, Icon]) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={`flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-bold transition ${view === v ? 'bg-brand-ink text-white' : 'text-black/60 hover:text-black'}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      {view === 'kanban' ? <Kanban /> : <OrdersList />}
    </div>
  )
}

// ===========================================================================
// KANBAN
// ===========================================================================
const COLUMNS: OrderStatus[] = ['novo', 'confirmado', 'em_preparo', 'pronto', 'em_entrega', 'concluido']

function Kanban() {
  const { orders, loading, error, refresh } = useOrders()
  const [mobileCol, setMobileCol] = useState<OrderStatus>('novo')

  const cols = useMemo(() => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const m = new Map<OrderStatus, OrderWithItems[]>(COLUMNS.map((c) => [c, []]))
    for (const o of orders) {
      if (o.status === 'cancelado') continue
      if (o.status === 'concluido' && new Date(o.created_at) < start) continue
      m.get(o.status)?.push(o)
    }
    // mais antigos primeiro (fila), exceto concluídos (mais recentes primeiro)
    for (const [k, list] of m) list.sort((a, b) => (k === 'concluido' ? b.created_at.localeCompare(a.created_at) : a.created_at.localeCompare(b.created_at)))
    return m
  }, [orders])

  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={refresh} />

  const cancelledToday = orders.filter((o) => o.status === 'cancelado').length

  return (
    <>
      {/* celular/tablet: uma etapa por vez */}
      <div className="mb-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6 xl:hidden" role="tablist" aria-label="Etapas">
        {COLUMNS.map((c) => {
          const n = cols.get(c)!.length
          const on = mobileCol === c
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={on}
              aria-label={`${STATUS_LABEL[c]}: ${n}`}
              onClick={() => setMobileCol(c)}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-lg border px-1 py-2 ${on ? 'border-brand-ink bg-brand-ink text-white' : 'border-black/10 bg-white'}`}
            >
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[c] }} aria-hidden="true" />
                <span className={`rounded-full px-1.5 text-sm font-extrabold tabular-nums ${c === 'novo' && n ? 'bg-brand-red text-white' : ''}`}>{n}</span>
              </span>
              <span className="w-full truncate text-center text-[11px] font-bold leading-tight">{c === 'em_preparo' ? 'Em preparo' : STATUS_SHORT[c]}</span>
            </button>
          )
        })}
      </div>
      <div className="xl:hidden">
        <Column status={mobileCol} orders={cols.get(mobileCol)!} />
      </div>

      {/* desktop: etapas em andamento lado a lado; concluídos de hoje logo abaixo */}
      <div className="hidden gap-3 xl:grid xl:grid-cols-5">
        {COLUMNS.filter((c) => c !== 'concluido').map((c) => (
          <Column key={c} status={c} orders={cols.get(c)!} />
        ))}
      </div>
      <div className="mt-5 hidden xl:block">
        <Done orders={cols.get('concluido')!} />
      </div>
      {cancelledToday > 0 && <p className="mt-4 text-xs text-black/50">{cancelledToday} pedido(s) cancelado(s) hoje · veja em "Lista e busca".</p>}
    </>
  )
}

function Done({ orders }: { orders: OrderWithItems[] }) {
  const { select } = useOrderSelection()
  return (
    <section aria-label="Concluídos" className="rounded-lg border-t-[3px] bg-black/[.035] p-3" style={{ borderColor: STATUS_COLOR.concluido }}>
      <h2 className="mb-2 flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.12em]">
        Concluídos hoje <span className="rounded-full bg-white px-2 text-xs tabular-nums">{orders.length}</span>
      </h2>
      {orders.length === 0 ? (
        <p className="py-3 text-xs text-black/40">Nenhum pedido concluído hoje.</p>
      ) : (
        <div className="grid grid-cols-3 gap-2 2xl:grid-cols-5">
          {orders.map((o) => (
            <button key={o.id} type="button" onClick={() => select(o.id)} className="flex items-center gap-3 rounded-md bg-white px-3 py-2 text-left text-sm ring-1 ring-black/[.06] hover:ring-black/20">
              <span className="font-display text-lg">#{o.number}</span>
              <span className="min-w-0 flex-1 truncate">{o.customer_name}</span>
              <span className="text-xs tabular-nums text-black/50">{timeOf(o.completed_at ?? o.updated_at)}</span>
              <b className="whitespace-nowrap tabular-nums">{formatBRL(Number(o.total))}</b>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

function Column({ status, orders }: { status: OrderStatus; orders: OrderWithItems[] }) {
  return (
    <section className="flex min-h-[200px] flex-col rounded-lg bg-black/[.035]" aria-label={STATUS_SHORT[status]}>
      <header className="flex items-center gap-2 border-t-[3px] px-3 pb-2 pt-3" style={{ borderColor: STATUS_COLOR[status] }}>
        <h2 className="flex-1 text-[12px] font-extrabold uppercase tracking-[0.12em]">{STATUS_SHORT[status]}</h2>
        <span className="rounded-full bg-white px-2 text-xs font-bold tabular-nums">{orders.length}</span>
      </header>
      <div className="flex flex-1 flex-col gap-2.5 p-2 pt-0">
        {orders.length === 0 && <p className="px-2 py-8 text-center text-xs text-black/35">{status === 'novo' ? 'Nenhum pedido aguardando.' : 'Vazio'}</p>}
        {orders.map((o) => (
          <OrderCard key={o.id} order={o} />
        ))}
      </div>
    </section>
  )
}

function OrderCard({ order: o }: { order: OrderWithItems }) {
  const { settings, unseen } = useOrders()
  const { select } = useOrderSelection()
  const { change, busy } = useStatusActions()
  const now = useNow(30_000)
  const next = nextStep(o)
  const late = isLate(o, settings?.late_after_minutes ?? 30, now)
  const isNew = o.status === 'novo'
  const itemsCount = o.order_items.reduce((s, i) => s + i.qty, 0)

  return (
    <article
      className={`group relative rounded-md bg-white shadow-[0_1px_2px_rgba(0,0,0,.06)] ring-1 transition hover:ring-black/20 ${
        isNew ? `ring-brand-red ${unseen.has(o.id) ? 'adm-new' : ''}` : late ? 'ring-brand-wine' : 'ring-black/[.06]'
      }`}
    >
      <button type="button" onClick={() => select(o.id)} className="block w-full p-3 text-left" aria-label={`Abrir pedido ${o.number} de ${o.customer_name}`}>
        <div className="flex items-start justify-between gap-2">
          <span className="font-display text-[22px] leading-none tracking-wide">#{o.number}</span>
          <span className={`flex items-center gap-1 text-xs font-bold tabular-nums ${late ? 'text-brand-wine' : 'text-black/45'}`} title={`Recebido às ${timeOf(o.created_at)}`}>
            {late && <AlarmClock className="h-3.5 w-3.5" aria-hidden="true" />}
            {elapsed(o.created_at, now)}
          </span>
        </div>
        <p className="mt-1.5 truncate text-sm font-bold">{o.customer_name}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-black/55">
          {o.fulfillment === 'entrega' ? <Bike className="h-3.5 w-3.5" aria-hidden="true" /> : <Store className="h-3.5 w-3.5" aria-hidden="true" />}
          {FULFILLMENT_LABEL[o.fulfillment]}
          {o.address?.district && <span className="truncate">· {o.address.district}</span>}
        </p>
        <ul className="mt-2 space-y-0.5 text-xs text-black/70">
          {o.order_items.slice(0, 3).map((i) => (
            <li key={i.id} className="truncate">
              <b>{i.qty}x</b> {i.product_name}
            </li>
          ))}
          {o.order_items.length > 3 && <li className="text-black/45">+ {o.order_items.length - 3} item(ns)</li>}
        </ul>
        {(o.notes || o.order_items.some((i) => i.notes || i.removed.length)) && (
          <p className="mt-2 rounded bg-brand-gold/15 px-2 py-1 text-[11px] font-bold text-[#6f5418]">Tem observações</p>
        )}
        <div className="mt-2 flex items-center justify-between border-t border-dashed border-black/10 pt-2 text-xs">
          <span className="truncate text-black/50">
            {itemsCount} {itemsCount === 1 ? 'item' : 'itens'} · {o.payment_method_name ?? 'a combinar'}
          </span>
          <b className="whitespace-nowrap tabular-nums">{formatBRL(Number(o.total))}</b>
        </div>
      </button>
      {next && (
        <div className="px-3 pb-3">
          <Button size="sm" variant={isNew ? 'primary' : 'dark'} className="w-full" loading={busy === o.id} onClick={() => change(o, next.to)}>
            {next.label}
          </Button>
        </div>
      )}
    </article>
  )
}

// ===========================================================================
// LISTA (busca no banco, com filtros)
// ===========================================================================
const PAGE = 30
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function OrdersList() {
  const { changeTick } = useOrders()
  const { select } = useOrderSelection()
  const [from, setFrom] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() - 6)
    return iso(d)
  })
  const [to, setTo] = useState(() => iso(new Date()))
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [type, setType] = useState<FulfillmentType | ''>('')
  const [q, setQ] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState<OrderWithItems[] | null>(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(q.trim()), 350)
    return () => window.clearTimeout(t)
  }, [q])
  useEffect(() => setPage(0), [from, to, status, type, debouncedQ])

  useEffect(() => {
    let alive = true
    const run = async () => {
      setError('')
      let query = requireSupabase()
        .from('orders')
        .select('*, order_items(*)', { count: 'exact' })
        .gte('created_at', new Date(`${from}T00:00:00`).toISOString())
        .lt('created_at', new Date(new Date(`${to}T00:00:00`).getTime() + 86_400_000).toISOString())
        .order('created_at', { ascending: false })
        .range(page * PAGE, page * PAGE + PAGE - 1)
      if (status) query = query.eq('status', status)
      if (type) query = query.eq('fulfillment', type)
      if (debouncedQ) {
        const digits = debouncedQ.replace(/\D/g, '')
        const term = debouncedQ.replace(/[%,()]/g, ' ')
        const ors = [`customer_name.ilike.%${term}%`]
        if (digits) {
          ors.push(`customer_phone.ilike.%${digits}%`)
          if (digits.length <= 9) ors.push(`number.eq.${digits}`)
        }
        query = query.or(ors.join(','))
      }
      const { data, error: e, count } = await query
      if (!alive) return
      if (e) return setError(friendlyError(e, 'Não foi possível buscar os pedidos.'))
      setRows((data ?? []) as OrderWithItems[])
      setTotal(count ?? 0)
    }
    const t = window.setTimeout(run, rows ? 250 : 0)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
    // changeTick: atualiza quando chegam pedidos/alterações em tempo real
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, status, type, debouncedQ, page, changeTick, reload])

  const pages = Math.max(1, Math.ceil(total / PAGE))

  return (
    <Card>
      <div className="grid gap-3 border-b border-black/[.07] p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(4,1fr)]">
        <label className="relative block sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" aria-hidden="true" />
          <input className={`${inputCls} pl-9`} placeholder="Nº do pedido, nome ou telefone" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="block">
          <span className="sr-only">De</span>
          <input type="date" className={inputCls} value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} aria-label="Data inicial" />
        </label>
        <label className="block">
          <span className="sr-only">Até</span>
          <input type="date" className={inputCls} value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} aria-label="Data final" />
        </label>
        <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus | '')} aria-label="Status">
          <option value="">Todos os status</option>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select className={inputCls} value={type} onChange={(e) => setType(e.target.value as FulfillmentType | '')} aria-label="Tipo de pedido">
          <option value="">Entrega e retirada</option>
          <option value="entrega">Só entrega</option>
          <option value="retirada">Só retirada</option>
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setReload((n) => n + 1)} />
      ) : !rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <EmptyState icon={<Inbox className="h-6 w-6" />} title="Nenhum pedido encontrado" text="Ajuste o período ou os filtros." />
      ) : (
        <>
          {/* tabela (telas médias+) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/[.07] text-left text-[11px] font-extrabold uppercase tracking-wider text-black/45">
                  <th className="px-4 py-3">Pedido</th>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Tipo</th>
                  <th className="px-4 py-3">Pagamento</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[.05]">
                {rows.map((o) => (
                  <tr key={o.id} className="cursor-pointer hover:bg-black/[.02]" onClick={() => select(o.id)}>
                    <td className="px-4 py-3">
                      <button type="button" className="font-display text-lg tracking-wide hover:text-brand-red" onClick={(e) => { e.stopPropagation(); select(o.id) }}>
                        #{o.number}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums text-black/65">{dateTimeOf(o.created_at)}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold">{o.customer_name}</span>
                      {o.customer_phone && <span className="block text-xs text-black/45">{formatPhone(o.customer_phone)}</span>}
                    </td>
                    <td className="px-4 py-3">{FULFILLMENT_LABEL[o.fulfillment]}</td>
                    <td className="px-4 py-3 text-black/65">{o.payment_method_name ?? '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums">{formatBRL(Number(o.total))}</td>
                    <td className="px-4 py-3">
                      <StatusPill color={STATUS_COLOR[o.status]}>{STATUS_LABEL[o.status]}</StatusPill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* cartões (celular) */}
          <ul className="divide-y divide-black/[.06] md:hidden">
            {rows.map((o) => (
              <li key={o.id}>
                <button type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => select(o.id)}>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-display text-lg">#{o.number}</span>
                      <StatusPill color={STATUS_COLOR[o.status]}>{STATUS_LABEL[o.status]}</StatusPill>
                    </span>
                    <span className="block truncate text-sm font-semibold">{o.customer_name}</span>
                    <span className="block text-xs text-black/50">
                      {dateTimeOf(o.created_at)} · {FULFILLMENT_LABEL[o.fulfillment]}
                    </span>
                  </span>
                  <b className="tabular-nums">{formatBRL(Number(o.total))}</b>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-black/[.07] px-4 py-3 text-sm">
            <span className="text-black/55">
              {total} {total === 1 ? 'pedido' : 'pedidos'}
            </span>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)} icon={<ChevronLeft className="h-4 w-4" />} aria-label="Página anterior" />
              <span className="tabular-nums text-black/60">
                {page + 1} / {pages}
              </span>
              <Button size="sm" variant="ghost" disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)} icon={<ChevronRight className="h-4 w-4" />} aria-label="Próxima página" />
            </div>
          </div>
        </>
      )}
    </Card>
  )
}
