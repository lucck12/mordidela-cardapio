import { Bike, Clock, CreditCard, MapPin, MessageSquareText, Phone, Printer, Store, Undo2, User, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { OrderStatus, StatusHistoryRow } from '../../lib/backend/types'
import { formatBRL } from '../../lib/format'
import { friendlyError, requireSupabase } from '../../lib/supabase'
import { STATUS_COLOR, STATUS_LABEL, dateTimeOf, elapsed, formatPhone, isLate, nextStep, prevStep, timeOf, waLink, FULFILLMENT_LABEL } from '../status'
import { Button, Drawer, StatusPill, useConfirm, useToast } from '../ui'
import { useNow, useOrders, type OrderWithItems } from './OrdersProvider'
import { printTicket } from './printTicket'

/** Ações de status reutilizadas no detalhe, no kanban e na lista. */
export function useStatusActions() {
  const { updateStatus } = useOrders()
  const confirm = useConfirm()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const change = async (o: OrderWithItems, to: OrderStatus, opts: { undo?: boolean } = {}) => {
    let reason: string | undefined
    if (to === 'cancelado') {
      const r = await confirm({
        title: `Cancelar o pedido #${o.number}?`,
        message: 'O cliente verá o pedido como cancelado na página de acompanhamento. Esta ação não pode ser desfeita.',
        confirmLabel: 'Cancelar pedido',
        danger: true,
        input: { label: 'Motivo (aparece para o cliente)', placeholder: 'Ex.: produto em falta, cliente desistiu…' },
      })
      if (!r.ok) return
      reason = r.text
    } else if (to === 'concluido') {
      const r = await confirm({
        title: `Concluir o pedido #${o.number}?`,
        message: o.fulfillment === 'entrega' ? 'Confirme que o pedido foi entregue ao cliente.' : 'Confirme que o cliente retirou o pedido.',
        confirmLabel: 'Concluir',
      })
      if (!r.ok) return
    }
    setBusy(o.id)
    try {
      const prev = o.status
      await updateStatus(o, to, reason)
      toast('success', `Pedido #${o.number}: ${STATUS_LABEL[to]}`,
        !opts.undo && to !== 'cancelado' && prevStep({ status: to, fulfillment: o.fulfillment }) === prev
          ? { label: 'Desfazer', onClick: () => updateStatus({ ...o, status: to }, prev).catch((e) => toast('error', friendlyError(e))) }
          : undefined)
    } catch (e) {
      toast('error', friendlyError(e))
    } finally {
      setBusy(null)
    }
  }
  return { change, busy }
}

export function OrderDetail({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { byId, fetchOne, lastHistory, markSeen, settings } = useOrders()
  const [fallback, setFallback] = useState<OrderWithItems | null>(null)
  const [history, setHistory] = useState<StatusHistoryRow[]>([])
  const { change, busy } = useStatusActions()
  const now = useNow(30_000)

  // pedido antigo (lista/histórico) pode não estar no quadro em tempo real
  const order = (orderId && byId.get(orderId)) || (fallback?.id === orderId ? fallback : null)

  useEffect(() => {
    if (!orderId) return
    markSeen(orderId)
    if (!byId.get(orderId)) fetchOne(orderId).then(setFallback)
    requireSupabase()
      .from('order_status_history')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at')
      .then(({ data }) => setHistory((data ?? []) as StatusHistoryRow[]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId])

  useEffect(() => {
    if (lastHistory && lastHistory.order_id === orderId) {
      setHistory((h) => (h.some((x) => x.id === lastHistory.id) ? h : [...h, lastHistory]))
    }
  }, [lastHistory, orderId])

  // garante o histórico atualizado após uma ação feita neste aparelho
  useEffect(() => {
    if (!orderId || !order) return
    requireSupabase()
      .from('order_status_history')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at')
      .then(({ data }) => data && setHistory(data as StatusHistoryRow[]))
  }, [orderId, order?.status]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!orderId) return null
  const next = order ? nextStep(order) : null
  const prev = order ? prevStep(order) : null
  const late = order ? isLate(order, settings?.late_after_minutes ?? 30, now) : false
  const terminal = order && (order.status === 'concluido' || order.status === 'cancelado')

  return (
    <Drawer
      open
      onClose={onClose}
      title={
        order ? (
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display text-3xl font-normal tracking-wide">#{order.number}</span>
            <StatusPill color={STATUS_COLOR[order.status]}>{STATUS_LABEL[order.status]}</StatusPill>
          </span>
        ) : (
          'Pedido'
        )
      }
      subtitle={
        order && (
          <span className={late ? 'font-bold text-brand-wine' : ''}>
            Recebido às {timeOf(order.created_at)} · há {elapsed(order.created_at, now)}
            {late && ' · atrasado'}
          </span>
        )
      }
      footer={
        order &&
        !terminal && (
          <div className="flex flex-wrap items-center gap-2">
            {next && (
              <Button variant="primary" size="lg" className="min-w-[200px] flex-1" loading={busy === order.id} onClick={() => change(order, next.to)}>
                {next.label}
              </Button>
            )}
            {order.status === 'pronto' && order.fulfillment === 'entrega' && (
              <Button size="lg" onClick={() => change(order, 'concluido')} disabled={busy === order.id}>
                Concluir direto
              </Button>
            )}
            <Button variant="danger" size="lg" icon={<XCircle className="h-4 w-4" />} onClick={() => change(order, 'cancelado')} disabled={busy === order.id}>
              Cancelar
            </Button>
          </div>
        )
      }
    >
      {!order ? (
        <p className="p-6 text-sm text-black/50">Carregando pedido…</p>
      ) : (
        <div className="space-y-5 p-5">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<Printer className="h-4 w-4" />} onClick={() => printTicket(order, settings ? `${settings.name} ${settings.complement}` : undefined)}>
              Imprimir comanda
            </Button>
            {order.customer_phone && (
              <a
                href={waLink(order.customer_phone, `Olá, ${order.customer_name.split(' ')[0]}! Aqui é da Mordidela, sobre o seu pedido #${order.number}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[34px] items-center gap-2 rounded-md bg-[#1F8A3A] px-3 text-xs font-bold text-white hover:bg-[#176c2d]"
              >
                <Phone className="h-4 w-4" /> WhatsApp do cliente
              </a>
            )}
            {prev && !terminal && (
              <Button size="sm" variant="ghost" icon={<Undo2 className="h-4 w-4" />} onClick={() => change(order, prev, { undo: true })} disabled={busy === order.id}>
                Voltar para "{STATUS_LABEL[prev]}"
              </Button>
            )}
            {order.status === 'concluido' && prev && (
              <Button size="sm" variant="ghost" icon={<Undo2 className="h-4 w-4" />} onClick={() => change(order, prev, { undo: true })} disabled={busy === order.id}>
                Reabrir
              </Button>
            )}
          </div>

          {order.status === 'cancelado' && (
            <p className="rounded-md border border-brand-wine/25 bg-brand-wine/5 p-3 text-sm text-brand-wine">
              <b>Cancelado.</b> {order.cancel_reason ? `Motivo: ${order.cancel_reason}` : 'Sem motivo informado.'}
            </p>
          )}

          <Block title="Cliente" icon={<User className="h-4 w-4" />}>
            <p className="font-bold">{order.customer_name}</p>
            {order.customer_phone ? (
              <a href={`tel:+55${order.customer_phone}`} className="text-sm text-black/70 underline-offset-2 hover:underline">
                {formatPhone(order.customer_phone)}
              </a>
            ) : (
              <p className="text-sm text-black/45">Sem telefone</p>
            )}
          </Block>

          <Block title={FULFILLMENT_LABEL[order.fulfillment]} icon={order.fulfillment === 'entrega' ? <Bike className="h-4 w-4" /> : <Store className="h-4 w-4" />}>
            {order.address ? (
              <>
                <p className="font-semibold">
                  {order.address.street}, {order.address.number}
                  {order.address.complement ? ` · ${order.address.complement}` : ''}
                </p>
                <p className="text-sm text-black/70">{order.address.district}</p>
                {order.address.reference && <p className="text-sm text-black/60">Referência: {order.address.reference}</p>}
                <a
                  className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-brand-wine underline underline-offset-2"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${order.address.street}, ${order.address.number}, ${order.address.district}, ${settings?.address_city ?? ''}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MapPin className="h-3.5 w-3.5" /> Abrir no mapa
                </a>
              </>
            ) : (
              <p className="text-sm">Cliente retira no balcão.</p>
            )}
          </Block>

          <Block title="Itens" icon={<MessageSquareText className="h-4 w-4" />}>
            <ul className="divide-y divide-black/[.07]">
              {order.order_items.map((i) => (
                <li key={i.id} className="flex gap-3 py-2.5">
                  <span className="grid h-7 min-w-[28px] place-items-center rounded bg-brand-ink px-1 text-sm font-extrabold text-white">{i.qty}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{i.product_name}</p>
                    {i.options.map((op, k) => (
                      <p key={k} className="text-sm text-black/65">
                        + {op.name}
                        {Number(op.price) > 0 && <span className="text-black/45"> ({formatBRL(Number(op.price))})</span>}
                      </p>
                    ))}
                    {i.removed.map((r) => (
                      <p key={r} className="text-sm font-bold text-brand-wine">
                        Sem {r}
                      </p>
                    ))}
                    {i.notes && <p className="mt-1 rounded bg-brand-gold/15 px-2 py-1 text-sm font-semibold">Obs.: {i.notes}</p>}
                  </div>
                  <span className="shrink-0 text-sm tabular-nums">{formatBRL(Number(i.total))}</span>
                </li>
              ))}
            </ul>
            {order.notes && <p className="mt-2 rounded-md border-l-4 border-brand-gold bg-brand-gold/10 p-2.5 text-sm font-semibold">Observação do cliente: {order.notes}</p>}
          </Block>

          <Block title="Pagamento" icon={<CreditCard className="h-4 w-4" />}>
            <dl className="space-y-1 text-sm">
              <Row k="Subtotal" v={formatBRL(Number(order.subtotal))} />
              {order.fulfillment === 'entrega' && <Row k="Taxa de entrega" v={order.delivery_fee_pending ? 'a definir' : formatBRL(Number(order.delivery_fee ?? 0))} />}
              <div className="flex justify-between border-t border-black/10 pt-1.5 text-base font-extrabold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatBRL(Number(order.total))}</dd>
              </div>
              <Row k="Forma" v={order.payment_method_name ?? 'A combinar'} />
              {order.change_for && <Row k="Troco para" v={`${formatBRL(Number(order.change_for))} (levar ${formatBRL(Number(order.change_for) - Number(order.total))})`} />}
              {order.has_price_from && <p className="pt-1 text-xs text-black/55">Contém itens com preço "a partir de": confirme o valor final com o cliente.</p>}
            </dl>
          </Block>

          <Block title="Histórico" icon={<Clock className="h-4 w-4" />}>
            <ol className="space-y-2.5">
              {history.map((h) => (
                <li key={h.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_COLOR[h.to_status] }} aria-hidden="true" />
                  <div>
                    <p className="font-semibold">{STATUS_LABEL[h.to_status]}</p>
                    <p className="text-xs text-black/55">
                      {dateTimeOf(h.created_at)} · {h.changed_by_name ?? (h.changed_by ? 'Administrador' : 'Cliente (site)')}
                      {h.note && ` · ${h.note}`}
                    </p>
                  </div>
                </li>
              ))}
              {!history.length && <li className="text-sm text-black/45">Carregando…</li>}
            </ol>
          </Block>
        </div>
      )}
    </Drawer>
  )
}

function Block({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-black/[.08] bg-white p-4">
      <h3 className="mb-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-black/50">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  )
}

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-4">
    <dt className="text-black/60">{k}</dt>
    <dd className="text-right tabular-nums">{v}</dd>
  </div>
)
