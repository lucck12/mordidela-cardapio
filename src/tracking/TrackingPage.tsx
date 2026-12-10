import { linkTo } from '../lib/appPath'
import { Bike, Check, ChefHat, CircleX, Clock, PackageCheck, ShoppingBag, Store as StoreIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Logo } from '../components/ui/Logo'
import { WhatsAppIcon } from '../components/ui/BrandIcons'
import { store } from '../data/store'
import { settingsToStore } from '../lib/backend/publicData'
import { applyStore } from '../data/store'
import type { FulfillmentType, OrderStatus, StoreSettingsRow } from '../lib/backend/types'
import { formatBRL } from '../lib/format'
import { friendlyError, supabase } from '../lib/supabase'
import { whatsappLink } from '../lib/whatsapp'

interface Tracking {
  number: number
  status: OrderStatus
  fulfillment: FulfillmentType
  customer_first_name: string
  created_at: string
  subtotal: number
  delivery_fee: number | null
  delivery_fee_pending: boolean
  total: number
  has_price_from: boolean
  payment_method_name: string | null
  cancel_reason: string | null
  items: { name: string; qty: number; total: number; options: { name: string }[]; removed: string[]; notes: string | null }[]
  history: { status: OrderStatus; at: string }[]
}

const POLL_MS = 15_000
const time = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })

/** Página pública de acompanhamento: /pedido/<token>. Atualiza sozinha. */
export default function TrackingPage({ token }: { token: string }) {
  const [data, setData] = useState<Tracking | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) {
      setState('error')
      setError('Acompanhamento indisponível no momento.')
      return
    }
    if (!/^[0-9a-f-]{36}$/i.test(token)) {
      setState('notfound')
      return
    }
    const { data: r, error: e } = await supabase.rpc('get_order_tracking', { p_token: token })
    if (e) {
      setState((s) => (s === 'ok' ? 'ok' : 'error')) // mantém o último dado se só a atualização falhou
      setError(friendlyError(e))
      return
    }
    if (!r) {
      setState('notfound')
      return
    }
    setData(r as Tracking)
    setState('ok')
    setError('')
  }, [token])

  useEffect(() => {
    document.title = 'Acompanhar pedido · Mordidela'
    supabase
      ?.from('store_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data: s }) => s && applyStore(settingsToStore(s as StoreSettingsRow)))
    load()
    const t = window.setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS)
    const onVis = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [load])

  return (
    <div className="min-h-screen bg-brand-paper text-brand-ink">
      <header className="bg-brand-ink">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-4">
          <a href={linkTo('/')} aria-label="Voltar ao site da Mordidela">
            <Logo />
          </a>
          <a href={linkTo('/')} className="text-xs font-bold uppercase tracking-wider text-white/70 hover:text-white">
            Cardápio
          </a>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-8">
        {state === 'loading' && <p className="py-20 text-center text-black/55" role="status">Carregando seu pedido…</p>}
        {state === 'notfound' && (
          <div className="py-16 text-center">
            <p className="font-display text-4xl uppercase">Pedido não encontrado</p>
            <p className="mt-3 text-sm text-black/60">Confira se o link está completo ou fale com a loja pelo WhatsApp.</p>
            <a href={linkTo('/')} className="btn-primary mt-8">Ir para o cardápio</a>
          </div>
        )}
        {state === 'error' && !data && (
          <div className="py-16 text-center">
            <p className="font-display text-4xl uppercase">Não foi possível carregar</p>
            <p className="mt-3 text-sm text-black/60">{error}</p>
            <button type="button" onClick={load} className="btn-primary mt-8">Tentar de novo</button>
          </div>
        )}
        {data && <TrackingView data={data} stale={Boolean(error)} />}
      </main>
    </div>
  )
}

function TrackingView({ data, stale }: { data: Tracking; stale: boolean }) {
  const delivery = data.fulfillment === 'entrega'
  const steps: { s: OrderStatus; label: string; icon: typeof Check }[] = [
    { s: 'novo', label: 'Pedido recebido', icon: ShoppingBag },
    { s: 'confirmado', label: 'Confirmado pela loja', icon: Check },
    { s: 'em_preparo', label: 'Em preparação', icon: ChefHat },
    { s: 'pronto', label: delivery ? 'Pronto, aguardando entregador' : 'Pronto para retirada', icon: PackageCheck },
    ...(delivery ? [{ s: 'em_entrega' as OrderStatus, label: 'Saiu para entrega', icon: Bike }] : []),
    { s: 'concluido', label: delivery ? 'Entregue' : 'Retirado', icon: Check },
  ]
  const order: OrderStatus[] = steps.map((x) => x.s)
  const current = order.indexOf(data.status)
  const at = (s: OrderStatus) => [...data.history].reverse().find((h) => h.status === s)?.at
  const cancelled = data.status === 'cancelado'

  return (
    <>
      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-black/55">
        {data.customer_first_name ? `Olá, ${data.customer_first_name}` : 'Seu pedido'}
      </p>
      <h1 className="font-display text-6xl leading-none">Pedido #{data.number}</h1>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-black/60">
        <Clock className="h-4 w-4" aria-hidden="true" /> Feito às {time(data.created_at)} ·{' '}
        {delivery ? 'Entrega' : 'Retirada no balcão'}
      </p>
      {stale && <p className="mt-3 text-xs font-semibold text-brand-wine">Sem conexão: mostrando a última atualização.</p>}

      <section className="mt-8 bg-white p-5 shadow-sm" aria-live="polite">
        {cancelled ? (
          <div className="flex gap-3">
            <CircleX className="h-7 w-7 shrink-0 text-brand-wine" aria-hidden="true" />
            <div>
              <p className="text-lg font-extrabold">Pedido cancelado</p>
              {data.cancel_reason && <p className="mt-1 text-sm text-black/65">Motivo: {data.cancel_reason}</p>}
              <p className="mt-1 text-sm text-black/65">Em caso de dúvida, fale com a loja.</p>
            </div>
          </div>
        ) : (
          <ol className="space-y-0">
            {steps.map((step, i) => {
              const done = i <= current
              const now = i === current
              const Icon = step.icon
              return (
                <li key={step.s} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < steps.length - 1 && (
                    <span className={`absolute left-[17px] top-9 h-[calc(100%-36px)] w-0.5 ${i < current ? 'bg-brand-red' : 'bg-black/10'}`} aria-hidden="true" />
                  )}
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                      now ? 'bg-brand-red text-white ring-4 ring-brand-red/20' : done ? 'bg-brand-ink text-white' : 'bg-black/5 text-black/30'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="pt-1.5">
                    <p className={`text-sm font-bold ${done ? '' : 'text-black/40'}`}>
                      {step.label}
                      {now && <span className="sr-only"> (etapa atual)</span>}
                    </p>
                    {done && at(step.s) && <p className="text-xs text-black/50">{time(at(step.s)!)}</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </section>

      <section className="mt-6 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-extrabold uppercase tracking-wider">Itens</h2>
        <ul className="mt-3 divide-y divide-black/10">
          {data.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-4 py-2.5 text-sm">
              <div>
                <p className="font-semibold">
                  {it.qty}x {it.name}
                </p>
                {it.options.length > 0 && <p className="text-xs text-black/55">+ {it.options.map((o) => o.name).join(', ')}</p>}
                {it.removed.length > 0 && <p className="text-xs text-black/55">Sem {it.removed.join(', ')}</p>}
                {it.notes && <p className="text-xs text-black/55">Obs.: {it.notes}</p>}
              </div>
              <span className="shrink-0 tabular-nums">{formatBRL(Number(it.total))}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-black/10 pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-black/60">Subtotal</dt>
            <dd className="tabular-nums">{formatBRL(Number(data.subtotal))}</dd>
          </div>
          {delivery && (
            <div className="flex justify-between">
              <dt className="text-black/60">Taxa de entrega</dt>
              <dd className="tabular-nums">{data.delivery_fee_pending ? 'a confirmar' : formatBRL(Number(data.delivery_fee ?? 0))}</dd>
            </div>
          )}
          <div className="flex justify-between text-base font-extrabold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatBRL(Number(data.total))}</dd>
          </div>
          {data.payment_method_name && <p className="pt-1 text-xs text-black/55">Pagamento: {data.payment_method_name}</p>}
          {data.has_price_from && <p className="text-xs text-black/55">Itens com preço "a partir de": o valor final é confirmado pela loja.</p>}
        </dl>
      </section>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <a href={whatsappLink(`Olá! Sobre o meu pedido #${data.number}…`)} target="_blank" rel="noopener noreferrer" className="btn bg-[#1f8a3a] text-white hover:bg-[#176c2d]">
          <WhatsAppIcon /> Falar com a loja
        </a>
        <a href={linkTo('/')} className="btn-outline-dark">
          <StoreIcon className="h-4 w-4" aria-hidden="true" /> Voltar ao cardápio
        </a>
      </div>
      <p className="mt-6 text-center text-xs text-black/45">Esta página se atualiza sozinha. {store.whatsapp.display && `WhatsApp ${store.whatsapp.display}`}</p>
    </>
  )
}
