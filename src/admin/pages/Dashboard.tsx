import { AlarmClock, Bike, CheckCircle2, ChefHat, CircleDollarSign, Inbox, PackageCheck, Receipt, ShoppingBag, ThumbsUp } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { formatBRL } from '../../lib/format'
import { requireSupabase } from '../../lib/supabase'
import { ColumnChart } from '../charts'
import { useNow, useOrders } from '../orders/OrdersProvider'
import { useOrderSelection } from '../orders/selection'
import { navigate } from '../router'
import { STATUS_COLOR, STATUS_LABEL, elapsed, isLate } from '../status'
import { Card, ErrorState, SectionTitle, Spinner, StatusPill } from '../ui'

interface Series { bucket: string; orders: number; revenue: number }

export function DashboardPage() {
  const { orders, loading, error, refresh, settings, changeTick, unseen } = useOrders()
  const { select } = useOrderSelection()
  const now = useNow(30_000)
  const [week, setWeek] = useState<Series[] | null>(null)

  const today = useMemo(() => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    return orders.filter((o) => new Date(o.created_at) >= start)
  }, [orders])

  const count = (s: string) => orders.filter((o) => o.status === s).length
  const valid = today.filter((o) => o.status !== 'cancelado')
  const revenue = valid.reduce((s, o) => s + Number(o.total), 0)
  const ticket = valid.length ? revenue / valid.length : 0
  const late = orders.filter((o) => isLate(o, settings?.late_after_minutes ?? 30, now))

  // pedidos por hora (hoje)
  const byHour = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, h) => ({ h, n: 0 }))
    for (const o of today) if (o.status !== 'cancelado') hours[new Date(o.created_at).getHours()].n++
    const used = hours.filter((x) => x.n > 0).map((x) => x.h)
    const from = Math.min(16, ...used)
    const to = Math.max(23, ...used)
    return hours.slice(from, to + 1).map((x) => ({ key: String(x.h), label: `${x.h}h`, value: x.n }))
  }, [today])

  // faturamento dos últimos 7 dias (do relatório no banco)
  useEffect(() => {
    const t = window.setTimeout(async () => {
      const to = new Date()
      const from = new Date()
      from.setDate(to.getDate() - 6)
      const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const { data } = await requireSupabase().rpc('admin_report', { p_from: iso(from), p_to: iso(to), p_group: 'day' })
      if (data) setWeek((data as { series: Series[] }).series)
    }, 600)
    return () => window.clearTimeout(t)
  }, [changeTick])

  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={refresh} />

  const active = orders.filter((o) => ['novo', 'confirmado', 'em_preparo', 'pronto', 'em_entrega'].includes(o.status))

  return (
    <div className="space-y-6">
      {/* Destaque: o que precisa de ação agora */}
      {(count('novo') > 0 || late.length > 0) && (
        <div className="flex flex-wrap gap-3">
          {count('novo') > 0 && (
            <button type="button" onClick={() => navigate('pedidos')} className="adm-new flex flex-1 items-center gap-4 rounded-lg bg-brand-red p-4 text-left text-white sm:flex-none sm:pr-8">
              <Inbox className="h-8 w-8" aria-hidden="true" />
              <span>
                <span className="block font-display text-3xl leading-none">{count('novo')}</span>
                <span className="text-sm font-bold">{count('novo') === 1 ? 'pedido aguardando confirmação' : 'pedidos aguardando confirmação'}</span>
              </span>
            </button>
          )}
          {late.length > 0 && (
            <button type="button" onClick={() => navigate('pedidos')} className="flex flex-1 items-center gap-4 rounded-lg border-2 border-brand-wine bg-white p-4 text-left text-brand-wine sm:flex-none sm:pr-8">
              <AlarmClock className="h-8 w-8" aria-hidden="true" />
              <span>
                <span className="block font-display text-3xl leading-none">{late.length}</span>
                <span className="text-sm font-bold">{late.length === 1 ? 'pedido atrasado' : 'pedidos atrasados'} (mais de {settings?.late_after_minutes ?? 30} min)</span>
              </span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 [&>*]:min-w-0">
        <Kpi icon={<ShoppingBag />} label="Pedidos hoje" value={String(today.length)} sub={`${today.filter((o) => o.status === 'cancelado').length} cancelados`} />
        <Kpi icon={<CircleDollarSign />} label="Faturamento do dia" value={formatBRL(revenue)} sub="pedidos não cancelados" accent />
        <Kpi icon={<Receipt />} label="Ticket médio" value={formatBRL(ticket)} sub={`${valid.length} pedidos válidos`} />
        <Kpi icon={<CheckCircle2 />} label="Concluídos hoje" value={String(today.filter((o) => o.status === 'concluido').length)} />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 [&>*]:min-w-0">
        <Stage icon={<Inbox />} status="novo" label="Aguardando confirmação" n={count('novo')} />
        <Stage icon={<ThumbsUp />} status="confirmado" label="Confirmados" n={count('confirmado')} />
        <Stage icon={<ChefHat />} status="em_preparo" label="Em preparação" n={count('em_preparo')} />
        <Stage icon={<PackageCheck />} status="pronto" label="Prontos" n={count('pronto')} />
        <Stage icon={<Bike />} status="em_entrega" label="Em rota de entrega" n={count('em_entrega')} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
        <Card className="p-5">
          <SectionTitle>Faturamento · últimos 7 dias</SectionTitle>
          {week ? (
            <ColumnChart
              label="Faturamento por dia nos últimos 7 dias"
              format={formatBRL}
              data={week.map((d) => {
                const dt = new Date(`${d.bucket}T12:00:00`)
                return { key: d.bucket, label: dt.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' }).replace('.', ''), value: Number(d.revenue), sub: `${d.orders} pedidos` }
              })}
            />
          ) : (
            <Spinner />
          )}
        </Card>
        <Card className="p-5">
          <SectionTitle>Pedidos por hora · hoje</SectionTitle>
          {today.length ? (
            <ColumnChart label="Pedidos por hora hoje" color="#0B090A" format={(v) => `${v} ${v === 1 ? 'pedido' : 'pedidos'}`} data={byHour} />
          ) : (
            <p className="py-16 text-center text-sm text-black/45">Nenhum pedido hoje ainda.</p>
          )}
        </Card>
      </div>

      <Card>
        <div className="p-5 pb-2">
          <SectionTitle action={<button type="button" className="text-xs font-bold text-brand-wine underline underline-offset-2" onClick={() => navigate('pedidos')}>Abrir central de pedidos</button>}>
            Em andamento agora
          </SectionTitle>
        </div>
        {active.length === 0 ? (
          <p className="px-5 pb-6 text-sm text-black/45">Nenhum pedido em andamento.</p>
        ) : (
          <ul className="divide-y divide-black/[.06]">
            {active.slice(0, 8).map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => select(o.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-black/[.02]">
                  <span className="w-16 font-display text-xl">#{o.number}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {o.customer_name}
                    {unseen.has(o.id) && <span className="ml-2 rounded bg-brand-red px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-white">novo</span>}
                  </span>
                  <span className={`hidden text-xs tabular-nums sm:block ${isLate(o, settings?.late_after_minutes ?? 30, now) ? 'font-bold text-brand-wine' : 'text-black/50'}`}>há {elapsed(o.created_at, now)}</span>
                  <StatusPill color={STATUS_COLOR[o.status]}>{STATUS_LABEL[o.status]}</StatusPill>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

function Kpi({ icon, label, value, sub, accent }: { icon: ReactNode; label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <Card className={`relative overflow-hidden p-4 ${accent ? '!border-brand-ink !bg-brand-ink text-white' : ''}`}>
      <span className={`absolute right-3 top-3 [&>svg]:h-5 [&>svg]:w-5 ${accent ? 'text-brand-red' : 'text-black/25'}`} aria-hidden="true">
        {icon}
      </span>
      <p className={`text-[11px] font-extrabold uppercase tracking-[0.12em] ${accent ? 'text-white/60' : 'text-black/50'}`}>{label}</p>
      <p className="mt-2 text-2xl font-extrabold tabular-nums sm:text-[28px]">{value}</p>
      {sub && <p className={`mt-0.5 text-xs ${accent ? 'text-white/50' : 'text-black/45'}`}>{sub}</p>}
    </Card>
  )
}

function Stage({ icon, status, label, n }: { icon: ReactNode; status: keyof typeof STATUS_COLOR; label: string; n: number }) {
  return (
    <button type="button" onClick={() => navigate('pedidos')} className="flex items-center gap-3 rounded-lg border border-black/[.08] bg-white p-3.5 text-left transition hover:border-black/20">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md [&>svg]:h-5 [&>svg]:w-5" style={{ background: `${STATUS_COLOR[status]}1A`, color: STATUS_COLOR[status] }} aria-hidden="true">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-extrabold leading-none tabular-nums">{n}</span>
        <span className="block truncate text-xs font-semibold text-black/55">{label}</span>
      </span>
    </button>
  )
}
