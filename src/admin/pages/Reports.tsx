import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatBRL } from '../../lib/format'
import { friendlyError, requireSupabase } from '../../lib/supabase'
import { ColumnChart, RankBars } from '../charts'
import { useOrders } from '../orders/OrdersProvider'
import { Button, Card, ErrorState, SectionTitle, Spinner, inputCls } from '../ui'

type Group = 'day' | 'week' | 'month'
interface Report {
  summary: {
    orders: number
    revenue: number
    avg_ticket: number
    items_sold: number
    delivery_fees: number
    cancelled: number
    cancelled_value: number
    completed: number
    delivery_orders: number
    pickup_orders: number
    pending_fee_orders: number
  }
  series: { bucket: string; orders: number; revenue: number; cancelled: number }[]
  top_products: { name: string; qty: number; revenue: number }[]
  categories: { name: string; qty: number; revenue: number }[]
  payments: { name: string; orders: number; revenue: number }[]
  hours: { hour: number; orders: number }[]
  cancelled_orders: { number: number; customer_name: string; total: number; cancel_reason: string | null; created_at: string }[]
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}
const PRESETS: { id: string; label: string; range: () => [string, string, Group] }[] = [
  { id: 'hoje', label: 'Hoje', range: () => [iso(new Date()), iso(new Date()), 'day'] },
  { id: '7d', label: '7 dias', range: () => [iso(daysAgo(6)), iso(new Date()), 'day'] },
  { id: '30d', label: '30 dias', range: () => [iso(daysAgo(29)), iso(new Date()), 'day'] },
  { id: 'mes', label: 'Este mês', range: () => { const d = new Date(); return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), iso(d), 'day'] } },
  { id: '12s', label: '12 semanas', range: () => [iso(daysAgo(83)), iso(new Date()), 'week'] },
  { id: '12m', label: '12 meses', range: () => { const d = new Date(); return [iso(new Date(d.getFullYear() - 1, d.getMonth() + 1, 1)), iso(d), 'month'] } },
]

export function ReportsPage() {
  const { changeTick } = useOrders()
  const [preset, setPreset] = useState('7d')
  const [[from, to, group], setRange] = useState<[string, string, Group]>(PRESETS[1].range())
  const [data, setData] = useState<Report | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let alive = true
    setLoading(true)
    const t = window.setTimeout(async () => {
      const { data: r, error: e } = await requireSupabase().rpc('admin_report', { p_from: from, p_to: to, p_group: group })
      if (!alive) return
      setLoading(false)
      if (e) return setError(friendlyError(e, 'Não foi possível gerar o relatório.'))
      setError('')
      setData(r as Report)
    }, 200)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [from, to, group, changeTick, reload])

  const choose = (id: string) => {
    setPreset(id)
    setRange(PRESETS.find((p) => p.id === id)!.range())
  }

  const bucketLabel = (b: string) => {
    const d = new Date(`${b}T12:00:00`)
    if (group === 'month') return d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('. de', '/').replace('.', '')
    if (group === 'week') return `sem ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  }

  const exportCsv = () => {
    if (!data) return
    const lines = [['Período', 'Pedidos', 'Faturamento', 'Cancelados'], ...data.series.map((s) => [bucketLabel(s.bucket), s.orders, String(s.revenue).replace('.', ','), s.cancelled])]
    const blob = new Blob(['﻿' + lines.map((l) => l.join(';')).join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mordidela-faturamento-${from}-a-${to}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-end gap-3 p-4">
        <div className="no-scrollbar -mx-1 flex w-full min-w-0 gap-1.5 overflow-x-auto px-1 sm:mx-0 sm:w-auto sm:px-0" role="group" aria-label="Período">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" aria-pressed={preset === p.id} onClick={() => choose(p.id)} className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold ${preset === p.id ? 'bg-brand-ink text-white' : 'bg-black/[.04] text-black/60 hover:text-black'}`}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-xs font-bold text-black/55">
            De
            <input type="date" className={`${inputCls} mt-1 w-auto`} value={from} max={to} onChange={(e) => { if (e.target.value) { setPreset(''); setRange([e.target.value, to, group]) } }} />
          </label>
          <label className="text-xs font-bold text-black/55">
            Até
            <input type="date" className={`${inputCls} mt-1 w-auto`} value={to} min={from} onChange={(e) => { if (e.target.value) { setPreset(''); setRange([from, e.target.value, group]) } }} />
          </label>
          <label className="text-xs font-bold text-black/55">
            Agrupar por
            <select className={`${inputCls} mt-1 w-auto`} value={group} onChange={(e) => { setPreset(''); setRange([from, to, e.target.value as Group]) }}>
              <option value="day">Dia</option>
              <option value="week">Semana</option>
              <option value="month">Mês</option>
            </select>
          </label>
          <Button icon={<Download className="h-4 w-4" />} onClick={exportCsv} disabled={!data}>
            Exportar CSV
          </Button>
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={() => setReload((n) => n + 1)} />
      ) : !data ? (
        <Spinner />
      ) : (
        <div className={`space-y-5 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
            <Stat label="Faturamento" value={formatBRL(Number(data.summary.revenue))} sub={`inclui ${formatBRL(Number(data.summary.delivery_fees))} de taxas de entrega`} strong />
            <Stat label="Pedidos" value={String(data.summary.orders)} sub={`${data.summary.delivery_orders} entrega · ${data.summary.pickup_orders} retirada`} />
            <Stat label="Ticket médio" value={formatBRL(Number(data.summary.avg_ticket))} sub={`${data.summary.items_sold} itens vendidos`} />
            <Stat label="Cancelados" value={String(data.summary.cancelled)} sub={`${formatBRL(Number(data.summary.cancelled_value))} não faturados`} warn={data.summary.cancelled > 0} />
          </div>

          <Card className="p-5">
            <SectionTitle>Faturamento por {group === 'day' ? 'dia' : group === 'week' ? 'semana' : 'mês'}</SectionTitle>
            {data.summary.orders === 0 ? (
              <p className="py-14 text-center text-sm text-black/45">Nenhum pedido registrado neste período.</p>
            ) : (
              <ColumnChart label="Faturamento no período" height={220} format={formatBRL} data={data.series.map((s) => ({ key: s.bucket, label: bucketLabel(s.bucket), value: Number(s.revenue), sub: `${s.orders} pedidos` }))} />
            )}
          </Card>

          <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
            <Card className="p-5">
              <SectionTitle>Produtos mais vendidos</SectionTitle>
              <RankBars rows={data.top_products.map((p) => ({ name: p.name, value: Number(p.qty), sub: formatBRL(Number(p.revenue)) }))} format={(v) => `${v} un.`} />
            </Card>
            <Card className="p-5">
              <SectionTitle>Categorias mais vendidas</SectionTitle>
              <RankBars rows={data.categories.map((c) => ({ name: c.name, value: Number(c.revenue), sub: `${c.qty} un.` }))} format={formatBRL} color="#0B090A" />
            </Card>
            <Card className="p-5">
              <SectionTitle>Formas de pagamento</SectionTitle>
              <RankBars rows={data.payments.map((p) => ({ name: p.name, value: Number(p.orders), sub: formatBRL(Number(p.revenue)) }))} format={(v) => `${v} ${v === 1 ? 'pedido' : 'pedidos'}`} color="#D6A64B" />
            </Card>
            <Card className="p-5">
              <SectionTitle>Horários de pico</SectionTitle>
              {data.hours.length ? (
                <ColumnChart
                  label="Pedidos por horário"
                  color="#A00012"
                  format={(v) => `${v} ${v === 1 ? 'pedido' : 'pedidos'}`}
                  data={(() => {
                    const hs = data.hours.map((h) => h.hour)
                    const from = Math.min(...hs)
                    const to = Math.max(...hs)
                    return Array.from({ length: to - from + 1 }, (_, i) => {
                      const h = from + i
                      return { key: String(h), label: `${h}h`, value: Number(data.hours.find((x) => x.hour === h)?.orders ?? 0) }
                    })
                  })()}
                />
              ) : (
                <p className="py-6 text-center text-sm text-black/45">Sem dados no período.</p>
              )}
            </Card>
          </div>

          <Card>
            <div className="p-5 pb-3">
              <SectionTitle>Pedidos cancelados</SectionTitle>
            </div>
            {data.cancelled_orders.length === 0 ? (
              <p className="px-5 pb-6 text-sm text-black/45">Nenhum cancelamento no período.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-y border-black/[.07] text-left text-[11px] font-extrabold uppercase tracking-wider text-black/45">
                      <th className="px-5 py-2.5">Pedido</th>
                      <th className="px-5 py-2.5">Data</th>
                      <th className="px-5 py-2.5">Cliente</th>
                      <th className="px-5 py-2.5">Motivo</th>
                      <th className="px-5 py-2.5 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[.05]">
                    {data.cancelled_orders.map((c) => (
                      <tr key={c.number}>
                        <td className="px-5 py-2.5 font-bold">#{c.number}</td>
                        <td className="whitespace-nowrap px-5 py-2.5 text-black/60">{new Date(c.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td>
                        <td className="px-5 py-2.5">{c.customer_name}</td>
                        <td className="px-5 py-2.5 text-black/60">{c.cancel_reason ?? '—'}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{formatBRL(Number(c.total))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <p className="text-xs text-black/45">
            Valores calculados a partir dos pedidos registrados no sistema. Faturamento = pedidos não cancelados (inclui taxa de entrega quando definida).
            {data.summary.pending_fee_orders > 0 && ` ${data.summary.pending_fee_orders} pedido(s) de entrega estão sem taxa definida e entram sem a taxa.`}
          </p>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, sub, strong, warn }: { label: string; value: string; sub?: string; strong?: boolean; warn?: boolean }) {
  return (
    <Card className={`p-4 ${strong ? '!border-brand-ink !bg-brand-ink text-white' : ''}`}>
      <p className={`text-[11px] font-extrabold uppercase tracking-[0.12em] ${strong ? 'text-white/60' : 'text-black/50'}`}>{label}</p>
      <p className={`mt-2 text-2xl font-extrabold tabular-nums ${warn ? 'text-brand-wine' : ''}`}>{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${strong ? 'text-white/50' : 'text-black/45'}`}>{sub}</p>}
    </Card>
  )
}
