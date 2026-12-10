import { Bike, Clock, LoaderCircle, Store } from 'lucide-react'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useCart } from '../../context/CartContext'
import { fullAddress, store } from '../../data/store'
import { emptyCheckout, validateCheckout, type CheckoutErrors } from '../../lib/checkout'
import { formatBRL, LIMITS, maskPhone, parseMoney } from '../../lib/format'
import { canOrderNow, getOpenStatus } from '../../lib/hours'
import { newRequestId, placeOrder } from '../../lib/backend/orders'
import type { PlaceOrderResult } from '../../lib/backend/types'
import { friendlyError } from '../../lib/supabase'
import { load, save } from '../../lib/storage'
import { buildOrderMessage, whatsappLink, type CheckoutData } from '../../lib/whatsapp'
import { WhatsAppIcon } from '../ui/BrandIcons'

const CUSTOMER_KEY = 'mordidela:customer:v1'
/** Campos lembrados para o próximo pedido (somente neste aparelho). */
const REMEMBER: (keyof CheckoutData)[] = ['name', 'phone', 'fulfillment', 'street', 'number', 'district', 'complement', 'reference']

export function CheckoutForm({ onSent, onPlaced }: { onSent: () => void; onPlaced: (r: PlaceOrderResult) => void }) {
  const { lines, totals } = useCart()
  const [data, setData] = useState<CheckoutData>(() => {
    const saved = load<Partial<CheckoutData>>(CUSTOMER_KEY, {})
    const base = emptyCheckout()
    for (const k of REMEMBER) if (typeof saved[k] === 'string') (base as unknown as Record<string, unknown>)[k] = saved[k]
    if (!store.delivery.available) base.fulfillment = 'retirada'
    if (!store.delivery.pickupAvailable) base.fulfillment = 'entrega'
    return base
  })
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  // trava imediata (o estado do React só atualiza no próximo desenho da tela)
  const sendingRef = useRef(false)
  const [serverError, setServerError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  // mesmo id enquanto o formulário estiver aberto: reenvio/duplo clique não duplica o pedido
  const requestId = useRef(newRequestId())
  const online = store.onlineOrders

  const isDelivery = data.fulfillment === 'entrega'
  const total = isDelivery ? totals.total : totals.subtotal
  const method = store.paymentMethods.find((p) => p.id === data.paymentId)
  const status = getOpenStatus()
  const blockedClosed = !canOrderNow()
  const minOrder = store.delivery.minimumOrder
  const belowMinimum = minOrder !== null && totals.subtotal < minOrder
  const unavailableMode = (isDelivery && !store.delivery.available) || (!isDelivery && !store.delivery.pickupAvailable)
  const blocked = blockedClosed || belowMinimum || unavailableMode

  const errors: CheckoutErrors = useMemo(() => (submitted ? validateCheckout(data, total) : {}), [submitted, data, total])

  const set = <K extends keyof CheckoutData>(key: K, value: CheckoutData[K]) => setData((d) => ({ ...d, [key]: value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (sending || sendingRef.current || blocked) return
    setSubmitted(true)
    setServerError('')
    const errs = validateCheckout(data, total)
    const first = Object.keys(errs)[0]
    if (first) {
      const el = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)
      el?.focus()
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    const remember: Partial<CheckoutData> = {}
    for (const k of REMEMBER) (remember as Record<string, unknown>)[k] = data[k]
    save(CUSTOMER_KEY, remember)

    sendingRef.current = true
    setSending(true)
    if (online) {
      try {
        const result = await placeOrder(lines, data, requestId.current)
        onPlaced(result)
      } catch (error) {
        setServerError(friendlyError(error, 'Não foi possível enviar o pedido. Tente de novo.'))
        sendingRef.current = false
        setSending(false)
      }
      return
    }
    const changeFor = data.changeFor ? formatBRL(parseMoney(data.changeFor)) : ''
    const url = whatsappLink(buildOrderMessage(lines, totals, { ...data, changeFor }))
    const win = window.open(url, '_blank')
    if (win) win.opener = null
    else window.location.href = url // bloqueador de pop-up: abre na mesma aba
    window.setTimeout(() => {
      sendingRef.current = false
      setSending(false)
      onSent()
    }, 600)
  }

  const err = (k: keyof CheckoutData) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `err-${k}` } : {})
  const cls = (k: keyof CheckoutData) => `field ${errors[k] ? 'field-error' : ''}`

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-6">
        {blockedClosed ? (
          <p className="flex gap-2 border-l-4 border-brand-wine bg-brand-paper p-3 text-sm text-black/80" role="status">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-wine" aria-hidden="true" />
            <span>
              <strong>{status.label}.</strong> No momento não estamos recebendo pedidos. Volte no horário de funcionamento.
            </span>
          </p>
        ) : (
          !status.open && (
            <p className="flex gap-2 bg-brand-paper p-3 text-sm text-black/75">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <strong>{status.label}.</strong> Você pode enviar o pedido agora; ele será respondido no horário de funcionamento.
              </span>
            </p>
          )
        )}
        {belowMinimum && (
          <p className="border-l-4 border-brand-wine bg-brand-paper p-3 text-sm text-black/80" role="status">
            O pedido mínimo é de <strong>{formatBRL(minOrder!)}</strong>. Faltam {formatBRL(minOrder! - totals.subtotal)} em produtos.
          </p>
        )}

        <Group title="Seus dados">
          <Field label="Nome" k="name" error={errors.name}>
            <input id="f-name" name="name" autoComplete="name" maxLength={LIMITS.name} value={data.name} onChange={(e) => set('name', e.target.value)} className={cls('name')} {...err('name')} />
          </Field>
          <Field label={`Telefone${isDelivery ? '' : ' (opcional)'}`} k="phone" error={errors.phone}>
            <input
              id="f-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              maxLength={16}
              placeholder="(22) 99999-9999"
              value={data.phone}
              onChange={(e) => set('phone', maskPhone(e.target.value))}
              className={cls('phone')}
              {...err('phone')}
            />
          </Field>
        </Group>

        <Group title="Como quer receber?">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Modalidade">
            {store.delivery.available && (
              <Choice active={isDelivery} onClick={() => set('fulfillment', 'entrega')} icon={<Bike className="h-5 w-5" />} title="Entrega" sub={store.delivery.regions.join(', ')} />
            )}
            {store.delivery.pickupAvailable && (
              <Choice active={!isDelivery} onClick={() => set('fulfillment', 'retirada')} icon={<Store className="h-5 w-5" />} title="Retirada" sub="No balcão, Centro" />
            )}
          </div>
          {!isDelivery && <p className="text-sm text-black/65">Retire em: {fullAddress}</p>}
        </Group>

        {isDelivery && (
          <Group title="Endereço de entrega">
            <div className="grid grid-cols-[1fr_96px] gap-3">
              <Field label="Rua" k="street" error={errors.street}>
                <input id="f-street" name="street" autoComplete="address-line1" maxLength={LIMITS.street} value={data.street} onChange={(e) => set('street', e.target.value)} className={cls('street')} {...err('street')} />
              </Field>
              <Field label="Número" k="number" error={errors.number}>
                <input id="f-number" name="number" inputMode="numeric" maxLength={LIMITS.number} value={data.number} onChange={(e) => set('number', e.target.value)} className={cls('number')} {...err('number')} />
              </Field>
            </div>
            <Field label="Bairro" k="district" error={errors.district}>
              <input id="f-district" name="district" autoComplete="address-level3" maxLength={LIMITS.district} value={data.district} onChange={(e) => set('district', e.target.value)} className={cls('district')} {...err('district')} />
            </Field>
            <Field label="Complemento (opcional)" k="complement">
              <input id="f-complement" name="complement" autoComplete="address-line2" placeholder="Apto, bloco, casa" maxLength={LIMITS.complement} value={data.complement} onChange={(e) => set('complement', e.target.value)} className="field" />
            </Field>
            <Field label="Ponto de referência (opcional)" k="reference">
              <input id="f-reference" name="reference" maxLength={LIMITS.reference} value={data.reference} onChange={(e) => set('reference', e.target.value)} className="field" />
            </Field>
          </Group>
        )}

        <Group title="Pagamento" note={store.paymentMethods.some((p) => p.provisional) ? 'Formas provisórias' : undefined}>
          {store.paymentMethods.length === 0 ? (
            <p className="text-sm text-black/65">A forma de pagamento é combinada com a Mordidela pelo WhatsApp.</p>
          ) : (
            <>
              <div className="grid gap-2" role="radiogroup" aria-label="Forma de pagamento" aria-describedby={errors.paymentId ? 'err-paymentId' : undefined}>
                {store.paymentMethods.map((p) => (
                  <label
                    key={p.id}
                    className={`flex min-h-[52px] cursor-pointer items-center gap-3 border px-4 transition ${
                      data.paymentId === p.id ? 'border-brand-ink bg-brand-paper' : errors.paymentId ? 'border-brand-wine' : 'border-black/15 hover:border-black/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentId"
                      checked={data.paymentId === p.id}
                      onChange={() => set('paymentId', p.id)}
                      className="h-5 w-5 accent-brand-red"
                    />
                    <span className="flex-1 text-[15px] font-semibold">{p.name}</span>
                  </label>
                ))}
              </div>
              {errors.paymentId && <ErrorText k="paymentId" msg={errors.paymentId} />}
              {method?.acceptsChange && (
                <div className="space-y-3 bg-brand-paper p-3">
                  <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
                    <input type="checkbox" checked={data.needsChange} onChange={(e) => set('needsChange', e.target.checked)} className="h-5 w-5 accent-brand-red" />
                    Preciso de troco
                  </label>
                  {data.needsChange && (
                    <Field label={`Troco para quanto? (total ${formatBRL(total)}${isDelivery && totals.deliveryFee === null ? ' + taxa' : ''})`} k="changeFor" error={errors.changeFor}>
                      <input
                        id="f-changeFor"
                        name="changeFor"
                        inputMode="decimal"
                        placeholder="Ex.: R$ 100,00"
                        maxLength={12}
                        value={data.changeFor}
                        onChange={(e) => set('changeFor', e.target.value)}
                        className={cls('changeFor')}
                        {...err('changeFor')}
                      />
                    </Field>
                  )}
                </div>
              )}
            </>
          )}
        </Group>

        <Group title="Observações gerais">
          <label htmlFor="f-notes" className="sr-only">
            Observações gerais
          </label>
          <textarea
            id="f-notes"
            name="notes"
            rows={2}
            maxLength={LIMITS.notes}
            placeholder="Algo que a gente precisa saber?"
            value={data.notes}
            onChange={(e) => set('notes', e.target.value)}
            className="field resize-none"
          />
        </Group>
      </div>

      <footer className="border-t border-black/10 bg-brand-paper px-4 py-4 sm:px-6" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-black/65">Subtotal</dt>
            <dd className="font-bold tabular-nums">{formatBRL(totals.subtotal)}</dd>
          </div>
          {isDelivery && (
            <div className="flex justify-between">
              <dt className="text-black/65">Taxa de entrega</dt>
              <dd className="font-semibold">{totals.deliveryFee === null ? 'a confirmar' : formatBRL(totals.deliveryFee)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between border-t border-black/10 pt-1.5">
            <dt className="font-extrabold uppercase">Total</dt>
            <dd className="text-xl font-extrabold tabular-nums">
              {formatBRL(total)}
              {isDelivery && totals.deliveryFee === null && <span className="text-xs font-semibold text-black/55"> + taxa</span>}
            </dd>
          </div>
        </dl>
        {submitted && Object.keys(errors).length > 0 && (
          <p className="mt-3 text-sm font-semibold text-brand-wine" role="alert">
            Confira os campos destacados.
          </p>
        )}
        {serverError && (
          <p className="mt-3 text-sm font-semibold text-brand-wine" role="alert">
            {serverError}
          </p>
        )}
        {online ? (
          <>
            <button type="submit" disabled={sending || blocked} className="btn-primary mt-4 w-full disabled:cursor-not-allowed disabled:opacity-50">
              {sending ? (
                <>
                  <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> Enviando pedido…
                </>
              ) : blockedClosed ? (
                'Loja fechada'
              ) : (
                `Fazer pedido · ${formatBRL(total)}`
              )}
            </button>
            <p className="mt-2 text-center text-xs text-black/55">Na próxima tela você acompanha o andamento do pedido.</p>
          </>
        ) : (
          <>
            <button type="submit" disabled={sending || blocked} className="btn mt-4 w-full bg-[#1f8a3a] text-white hover:bg-[#176c2d] disabled:cursor-not-allowed disabled:opacity-50">
              <WhatsAppIcon /> {sending ? 'Abrindo WhatsApp…' : 'Enviar pelo WhatsApp'}
            </button>
            <p className="mt-2 text-center text-xs text-black/55">O pedido só é confirmado após a resposta da Mordidela no WhatsApp.</p>
          </>
        )}
      </footer>
    </form>
  )
}

function Group({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 flex w-full items-center justify-between">
        <span className="text-sm font-extrabold uppercase tracking-wider">{title}</span>
        {note && <span className="tag-provisional-light">{note}</span>}
      </legend>
      {children}
    </fieldset>
  )
}

function Field({ label, k, error, children }: { label: string; k: keyof CheckoutData; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={`f-${k}`} className="label">
        {label}
      </label>
      {children}
      {error && <ErrorText k={k} msg={error} />}
    </div>
  )
}

const ErrorText = ({ k, msg }: { k: string; msg: string }) => (
  <p id={`err-${k}`} className="mt-1.5 text-[13px] font-semibold text-brand-wine">
    {msg}
  </p>
)

function Choice({ active, onClick, icon, title, sub }: { active: boolean; onClick: () => void; icon: ReactNode; title: string; sub: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex flex-col items-start gap-1 border-2 p-3 text-left transition ${active ? 'border-brand-ink bg-brand-ink text-white' : 'border-black/15 hover:border-black/40'}`}
    >
      <span className={active ? 'text-brand-red' : ''}>{icon}</span>
      <span className="text-sm font-extrabold uppercase tracking-wide">{title}</span>
      <span className={`text-xs ${active ? 'text-white/70' : 'text-black/55'}`}>{sub}</span>
    </button>
  )
}
