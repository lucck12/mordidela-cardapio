import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { PaymentMethod } from '../../data/store'
import type { StoreSettingsRow } from '../../lib/backend/types'
import { maskPhone, onlyDigits, parseMoney } from '../../lib/format'
import { friendlyError, requireSupabase } from '../../lib/supabase'
import { slugId } from '../menu/useCatalog'
import { useOrders } from '../orders/OrdersProvider'
import { AccountSecurity } from '../security'
import { Button, Card, Field, IconButton, Spinner, Switch, inputCls, useToast } from '../ui'

const DAYS = [
  { day: 1, label: 'Segunda' },
  { day: 2, label: 'Terça' },
  { day: 3, label: 'Quarta' },
  { day: 4, label: 'Quinta' },
  { day: 5, label: 'Sexta' },
  { day: 6, label: 'Sábado' },
  { day: 0, label: 'Domingo' },
]

type Form = Omit<StoreSettingsRow, 'delivery_fee' | 'min_order' | 'prep_time_min' | 'prep_time_max' | 'late_after_minutes' | 'delivery_regions'> & {
  delivery_fee: string
  min_order: string
  prep_time_min: string
  prep_time_max: string
  late_after_minutes: string
  delivery_regions: string
  whatsapp_local: string
}

const money = (n: number | null) => (n === null || n === undefined ? '' : Number(n).toFixed(2).replace('.', ','))
// "24:30" (fechamento depois da meia-noite) <-> "00:30" + marcação
const toInput = (hhmm: string | null) => {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  return `${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function toForm(s: StoreSettingsRow): Form {
  const local = s.whatsapp_number.startsWith('55') ? s.whatsapp_number.slice(2) : s.whatsapp_number
  return {
    ...s,
    delivery_fee: money(s.delivery_fee),
    min_order: money(s.min_order),
    prep_time_min: s.prep_time_min ? String(s.prep_time_min) : '',
    prep_time_max: s.prep_time_max ? String(s.prep_time_max) : '',
    late_after_minutes: String(s.late_after_minutes),
    delivery_regions: s.delivery_regions.join(', '),
    whatsapp_local: maskPhone(local),
  }
}

export function SettingsPage() {
  const { settings, setSettings } = useOrders()
  const toast = useToast()
  const [f, setF] = useState<Form | null>(null)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (settings && !f) setF(toForm(settings))
  }, [settings, f])

  if (!f) return <Spinner />
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => (x ? { ...x, [k]: v } : x))

  const hour = (day: number) => f.hours.find((h) => h.day === day) ?? { day, open: null, close: null }
  const setHour = (day: number, patch: Partial<{ open: string | null; close: string | null }>) =>
    set('hours', [...f.hours.filter((h) => h.day !== day), { ...hour(day), ...patch }].sort((a, b) => a.day - b.day))

  const setPayment = (i: number, patch: Partial<PaymentMethod>) => set('payment_methods', f.payment_methods.map((p, k) => (k === i ? { ...p, ...patch } : p)))

  const save = async () => {
    const e: Record<string, string> = {}
    if (!f.name.trim()) e.name = 'Informe o nome.'
    const wa = onlyDigits(f.whatsapp_local)
    if (wa.length < 10 || wa.length > 11) e.whatsapp = 'WhatsApp com DDD, ex.: (22) 99229-5300.'
    const fee = f.delivery_fee.trim() ? parseMoney(f.delivery_fee) : null
    if (fee !== null && (Number.isNaN(fee) || fee < 0)) e.delivery_fee = 'Valor inválido.'
    const min = f.min_order.trim() ? parseMoney(f.min_order) : null
    if (min !== null && (Number.isNaN(min) || min < 0)) e.min_order = 'Valor inválido.'
    const pmin = f.prep_time_min ? Number(f.prep_time_min) : null
    const pmax = f.prep_time_max ? Number(f.prep_time_max) : null
    if (pmin && pmax && pmin > pmax) e.prep = 'O mínimo não pode ser maior que o máximo.'
    const late = Number(f.late_after_minutes)
    if (!late || late < 5 || late > 600) e.late = 'Entre 5 e 600 minutos.'
    if (!f.delivery_enabled && !f.pickup_enabled) e.modes = 'Deixe pelo menos entrega ou retirada ligada.'
    if (f.payment_methods.some((p) => !p.name.trim())) e.payments = 'Preencha o nome de todas as formas de pagamento.'
    // horários: abre e fecha preenchidos juntos
    const hours = f.hours.map((h) => {
      if (!h.open || !h.close) return { day: h.day, open: null, close: null }
      const [oh, om] = h.open.split(':').map(Number)
      let [ch, cm] = h.close.split(':').map(Number)
      if (ch * 60 + cm <= oh * 60 + om) ch += 24 // fecha depois da meia-noite
      return { day: h.day, open: h.open, close: `${String(ch).padStart(2, '0')}:${String(cm).padStart(2, '0')}` }
    })
    if (f.hours.some((h) => (h.open && !h.close) || (!h.open && h.close))) e.hours = 'Preencha abertura e fechamento (ou deixe o dia fechado).'
    if (f.instagram_url.trim() && !/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._/-]*$/.test(f.instagram_url.trim()))
      e.instagram_url = 'Use o link do perfil, começando com https://www.instagram.com/'
    if (f.closed_message.trim().length > 300) e.closed_message = 'Mensagem muito longa (máximo 300 caracteres).'
    setErrors(e)
    if (Object.keys(e).length) return toast('error', 'Confira os campos destacados.')

    setSaving(true)
    const row = {
      name: f.name.trim(),
      complement: f.complement.trim(),
      whatsapp_number: `55${wa}`,
      whatsapp_display: maskPhone(wa),
      phone_display: f.phone_display.trim(),
      instagram_handle: f.instagram_handle.trim(),
      instagram_url: f.instagram_url.trim(),
      address_street: f.address_street.trim(),
      address_district: f.address_district.trim(),
      address_city: f.address_city.trim(),
      address_state: f.address_state.trim().toUpperCase(),
      address_postal_code: f.address_postal_code?.trim() || null,
      hours,
      open_mode: f.open_mode,
      closed_message: f.closed_message.trim(),
      accept_orders_when_closed: f.accept_orders_when_closed,
      prep_time_min: pmin,
      prep_time_max: pmax,
      delivery_enabled: f.delivery_enabled,
      pickup_enabled: f.pickup_enabled,
      delivery_regions: f.delivery_regions.split(',').map((x) => x.trim()).filter(Boolean),
      delivery_fee: fee,
      min_order: min,
      payment_methods: f.payment_methods.map((p) => ({ id: p.id, name: p.name.trim(), ...(p.acceptsChange ? { acceptsChange: true } : {}) })),
      late_after_minutes: late,
    }
    const { data, error } = await requireSupabase().from('store_settings').update(row).eq('id', 1).select('*').single()
    setSaving(false)
    if (error) return toast('error', friendlyError(error, 'Não foi possível salvar.'))
    setSettings(data as StoreSettingsRow)
    setF(toForm(data as StoreSettingsRow))
    toast('success', 'Configurações salvas. O site já está usando os novos dados.')
  }

  return (
    <div className="max-w-4xl space-y-5 pb-20">
      <Section title="Funcionamento" text="Controla quando o cardápio aceita pedidos.">
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Status da loja">
          {(
            [
              ['auto', 'Seguir horário', 'Abre e fecha sozinha'],
              ['open', 'Aberta agora', 'Ignora o horário'],
              ['closed', 'Fechada agora', 'Não recebe pedidos'],
            ] as const
          ).map(([m, t, d]) => (
            <button key={m} type="button" role="radio" aria-checked={f.open_mode === m} onClick={() => set('open_mode', m)} className={`rounded-lg border-2 p-3 text-left ${f.open_mode === m ? 'border-brand-ink bg-brand-ink text-white' : 'border-black/10 bg-white hover:border-black/30'}`}>
              <span className="block text-sm font-extrabold">{t}</span>
              <span className={`text-xs ${f.open_mode === m ? 'text-white/60' : 'text-black/50'}`}>{d}</span>
            </button>
          ))}
        </div>
        <Field label="Aviso quando estiver fechada (opcional)" hint='Ex.: "Fechados hoje para manutenção. Voltamos amanhã às 16h40."'>
          <input className={inputCls} value={f.closed_message} onChange={(e) => set('closed_message', e.target.value)} maxLength={140} />
        </Field>
        <Switch label="Aceitar pedidos com a loja fechada" description="Desligado (recomendado): o cardápio mostra que está fechado e bloqueia o envio." checked={f.accept_orders_when_closed} onChange={(v) => set('accept_orders_when_closed', v)} />

        <div>
          <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-black/65">Horário de funcionamento</p>
          <div className="divide-y divide-black/[.06] rounded-lg border border-black/[.08]">
            {DAYS.map(({ day, label }) => {
              const h = hour(day)
              const open = Boolean(h.open)
              const overnight = h.close && h.open && Number(h.close.split(':')[0]) >= 24
              return (
                <div key={day} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <span className="w-20 text-sm font-bold">{label}</span>
                  <div className="w-28">
                    <Switch label={open ? 'Aberto' : 'Fechado'} checked={open} onChange={(v) => setHour(day, v ? { open: '16:40', close: '23:00' } : { open: null, close: null })} />
                  </div>
                  {open && (
                    <span className="flex items-center gap-2 text-sm">
                      <input type="time" className={`${inputCls} w-[120px]`} value={toInput(h.open)} onChange={(e) => setHour(day, { open: e.target.value })} aria-label={`${label}: abre às`} />
                      até
                      <input type="time" className={`${inputCls} w-[120px]`} value={toInput(h.close)} onChange={(e) => setHour(day, { close: e.target.value })} aria-label={`${label}: fecha às`} />
                      {overnight && <span className="text-xs text-black/50">(madrugada)</span>}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
          {errors.hours && <p className="mt-1 text-xs font-semibold text-brand-wine">{errors.hours}</p>}
          <p className="mt-1 text-xs text-black/50">Se o fechamento for depois da meia-noite, basta informar o horário (ex.: 00:30).</p>
        </div>
      </Section>

      <Section title="Entrega e retirada">
        <div className="grid gap-3 sm:grid-cols-2">
          <Switch label="Entrega (delivery)" checked={f.delivery_enabled} onChange={(v) => set('delivery_enabled', v)} />
          <Switch label="Retirada no balcão" checked={f.pickup_enabled} onChange={(v) => set('pickup_enabled', v)} />
        </div>
        {errors.modes && <p className="text-xs font-semibold text-brand-wine">{errors.modes}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Taxa de entrega (R$)" error={errors.delivery_fee} hint="Em branco = a loja informa a taxa ao cliente depois.">
            <input inputMode="decimal" className={inputCls} value={f.delivery_fee} onChange={(e) => set('delivery_fee', e.target.value)} placeholder="Ex.: 6,00" />
          </Field>
          <Field label="Pedido mínimo (R$)" error={errors.min_order} hint="Em branco = sem mínimo.">
            <input inputMode="decimal" className={inputCls} value={f.min_order} onChange={(e) => set('min_order', e.target.value)} placeholder="Ex.: 20,00" />
          </Field>
          <Field label="Tempo estimado de preparo (min)" error={errors.prep}>
            <span className="flex items-center gap-2">
              <input type="number" min={1} max={600} className={inputCls} value={f.prep_time_min} onChange={(e) => set('prep_time_min', e.target.value)} placeholder="30" aria-label="Mínimo" />
              a
              <input type="number" min={1} max={600} className={inputCls} value={f.prep_time_max} onChange={(e) => set('prep_time_max', e.target.value)} placeholder="50" aria-label="Máximo" />
            </span>
          </Field>
          <Field label="Destacar pedido atrasado após (min)" error={errors.late} hint="No painel, pedidos que não ficaram prontos nesse tempo ficam em vermelho.">
            <input type="number" min={5} max={600} className={inputCls} value={f.late_after_minutes} onChange={(e) => set('late_after_minutes', e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Regiões de entrega" hint="Separe por vírgula. Aparece no site.">
              <input className={inputCls} value={f.delivery_regions} onChange={(e) => set('delivery_regions', e.target.value)} />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Formas de pagamento" text="Aparecem para o cliente escolher no fechamento do pedido.">
        <div className="space-y-2">
          {f.payment_methods.map((p, i) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-md border border-black/[.08] px-3 py-2">
              <input className={`${inputCls} min-w-[180px] flex-1`} value={p.name} onChange={(e) => setPayment(i, { name: e.target.value })} aria-label="Nome da forma de pagamento" maxLength={60} />
              <Switch label="Pede troco" checked={Boolean(p.acceptsChange)} onChange={(v) => setPayment(i, { acceptsChange: v })} />
              <IconButton label="Remover" className="text-brand-wine" onClick={() => set('payment_methods', f.payment_methods.filter((_, k) => k !== i))}>
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </div>
          ))}
        </div>
        {errors.payments && <p className="text-xs font-semibold text-brand-wine">{errors.payments}</p>}
        <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => set('payment_methods', [...f.payment_methods, { id: `${slugId('pagamento')}-${Date.now().toString(36)}`, name: '' }])}>
          Adicionar forma de pagamento
        </Button>
      </Section>

      <Section title="Dados da loja">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome" error={errors.name}>
            <input className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Complemento do nome">
            <input className={inputCls} value={f.complement} onChange={(e) => set('complement', e.target.value)} />
          </Field>
          <Field label="WhatsApp para pedidos" error={errors.whatsapp}>
            <input inputMode="tel" className={inputCls} value={f.whatsapp_local} onChange={(e) => set('whatsapp_local', maskPhone(e.target.value))} />
          </Field>
          <Field label="Telefone fixo (opcional)">
            <input inputMode="tel" className={inputCls} value={f.phone_display} onChange={(e) => set('phone_display', maskPhone(e.target.value))} />
          </Field>
          <Field label="Instagram (@)">
            <input className={inputCls} value={f.instagram_handle} onChange={(e) => set('instagram_handle', e.target.value)} />
          </Field>
          <Field label="Link do Instagram" error={errors.instagram_url}>
            <input className={inputCls} type="url" maxLength={200} placeholder="https://www.instagram.com/..." value={f.instagram_url} onChange={(e) => set('instagram_url', e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Endereço (rua e número)">
              <input className={inputCls} value={f.address_street} onChange={(e) => set('address_street', e.target.value)} />
            </Field>
          </div>
          <Field label="Bairro">
            <input className={inputCls} value={f.address_district} onChange={(e) => set('address_district', e.target.value)} />
          </Field>
          <div className="grid grid-cols-[1fr_80px_130px] gap-2">
            <Field label="Cidade">
              <input className={inputCls} value={f.address_city} onChange={(e) => set('address_city', e.target.value)} />
            </Field>
            <Field label="UF">
              <input className={inputCls} value={f.address_state} onChange={(e) => set('address_state', e.target.value)} maxLength={2} />
            </Field>
            <Field label="CEP">
              <input className={inputCls} value={f.address_postal_code ?? ''} onChange={(e) => set('address_postal_code', e.target.value)} />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Segurança da conta" text="Proteja o acesso ao painel. Estas opções valem só para a sua conta e são salvas na hora.">
        <AccountSecurity />
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-black/10 bg-white/95 px-4 py-3 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-4xl items-center justify-end gap-3">
          <Button variant="ghost" onClick={() => settings && setF(toForm(settings))}>
            Descartar alterações
          </Button>
          <Button variant="primary" size="lg" loading={saving} onClick={save}>
            Salvar configurações
          </Button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="text-base font-extrabold">{title}</h2>
      {text && <p className="mt-0.5 text-sm text-black/55">{text}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </Card>
  )
}
