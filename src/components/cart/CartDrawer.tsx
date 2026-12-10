import { ArrowLeft, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import { useCart } from '../../context/CartContext'
import { useDialog } from '../../hooks/useDialog'
import { formatBRL } from '../../lib/format'
import { CartLineItem } from './CartLineItem'
import { CheckoutForm } from './CheckoutForm'
import { OrderSent } from './OrderSent'
import { OrderPlaced } from './OrderPlaced'
import { rememberedOrders, trackingPath } from '../../lib/backend/orders'
import type { PlaceOrderResult } from '../../lib/backend/types'

type Step = 'cart' | 'checkout' | 'sent' | 'placed'

export function CartDrawer() {
  const { isOpen, close } = useCart()
  if (!isOpen) return null
  return <Drawer onClose={close} />
}

function Drawer({ onClose }: { onClose: () => void }) {
  const { lines, totals, clear } = useCart()
  const [rawStep, setStep] = useState<Step>('cart')
  const [confirmClear, setConfirmClear] = useState(false)
  const [placed, setPlaced] = useState<PlaceOrderResult | null>(null)
  const lastOrder = rememberedOrders()[0]
  const ref = useDialog<HTMLDivElement>(true, onClose)

  // Carrinho esvaziado durante o checkout volta para a etapa de itens
  const step: Step = rawStep === 'checkout' && lines.length === 0 ? 'cart' : rawStep

  const titles: Record<Step, string> = { cart: 'Seu pedido', checkout: 'Finalizar pedido', sent: 'Pedido enviado', placed: 'Pedido feito' }
  const empty = lines.length === 0

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      <div className="backdrop-enter absolute inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="drawer-enter absolute inset-y-0 right-0 flex w-full max-w-[480px] flex-col bg-white text-brand-ink shadow-2xl"
      >
        <header className="flex items-center gap-2 border-b border-black/10 bg-brand-ink px-3 py-3 text-white sm:px-5">
          {step === 'checkout' && (
            <button type="button" onClick={() => setStep('cart')} className="grid h-11 w-11 place-items-center hover:text-brand-red" aria-label="Voltar ao carrinho">
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <h2 id="cart-title" className="min-w-0 flex-1 truncate px-1 font-display text-[26px] uppercase tracking-wide xs:text-3xl">
            {titles[step]}
          </h2>
          <button type="button" onClick={onClose} className="grid h-11 w-11 place-items-center hover:text-brand-red" aria-label="Fechar carrinho">
            <X className="h-6 w-6" />
          </button>
        </header>

        {step === 'cart' && (
          <ol className="flex border-b border-black/10 text-[11px] font-bold uppercase tracking-wider" aria-label="Etapas">
            <li className="flex-1 border-b-2 border-brand-red px-4 py-2" aria-current="step">1. Itens</li>
            <li className="flex-1 px-4 py-2 text-black/45">2. Dados e envio</li>
          </ol>
        )}

        {step === 'placed' && placed ? (
          <OrderPlaced result={placed} onDone={onClose} />
        ) : step === 'sent' ? (
          <OrderSent
            onKeep={() => setStep('cart')}
            onClear={() => {
              clear()
              onClose()
            }}
          />
        ) : step === 'checkout' && !empty ? (
          <CheckoutForm
            onSent={() => setStep('sent')}
            onPlaced={(r) => {
              // pedido gravado no banco: o carrinho pode ser esvaziado
              setPlaced(r)
              setStep('placed')
              clear()
            }}
          />
        ) : empty ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <span className="grid h-20 w-20 place-items-center bg-brand-paper">
              <ShoppingBag className="h-9 w-9 text-black/35" aria-hidden="true" />
            </span>
            <p className="mt-6 font-display text-3xl uppercase">Seu carrinho está vazio</p>
            <p className="mt-2 text-sm text-black/60">Escolha seus favoritos no cardápio e eles aparecem aqui.</p>
            <a href="#cardapio" onClick={onClose} className="btn-primary mt-8">
              Ver cardápio
            </a>
            {lastOrder && (
              <a href={trackingPath(lastOrder.token)} className="mt-4 text-sm font-bold text-brand-wine underline underline-offset-4">
                Acompanhar meu pedido #{lastOrder.number}
              </a>
            )}
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
              <ul className="divide-y divide-black/10">
                {lines.map((l) => (
                  <CartLineItem key={l.lineId} line={l} />
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 py-4">
                <button type="button" onClick={onClose} className="text-sm font-bold text-brand-wine underline underline-offset-4">
                  + Continuar comprando
                </button>
                {confirmClear ? (
                  <span className="flex items-center gap-3 text-sm">
                    <span className="text-black/60">Limpar tudo?</span>
                    <button type="button" onClick={() => { clear(); setConfirmClear(false) }} className="font-bold text-brand-wine underline underline-offset-4">
                      Sim, limpar
                    </button>
                    <button type="button" onClick={() => setConfirmClear(false)} className="font-bold underline underline-offset-4">
                      Não
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirmClear(true)} className="text-sm font-semibold text-black/55 underline underline-offset-4 hover:text-brand-wine">
                    Limpar carrinho
                  </button>
                )}
              </div>
            </div>
            <footer className="border-t border-black/10 bg-brand-paper px-4 py-4 sm:px-6" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-black/65">Subtotal ({totals.itemCount} {totals.itemCount === 1 ? 'item' : 'itens'})</dt>
                  <dd className="font-bold tabular-nums">{formatBRL(totals.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-black/65">Taxa de entrega</dt>
                  <dd className="font-semibold tabular-nums">{totals.deliveryFee === null ? 'a confirmar' : formatBRL(totals.deliveryFee)}</dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-black/10 pt-2">
                  <dt className="font-extrabold uppercase tracking-wide">Total</dt>
                  <dd className="text-xl font-extrabold tabular-nums">{formatBRL(totals.total)}</dd>
                </div>
                {totals.deliveryFee === null && <p className="text-xs text-black/55">Em caso de entrega, a taxa é informada pela Mordidela no WhatsApp.</p>}
                {lines.some((l) => l.product.priceFrom) && (
                  <p className="text-xs text-black/55">Alguns itens têm preço inicial ("a partir de"). O valor final é confirmado pela Mordidela.</p>
                )}
              </dl>
              <button type="button" onClick={() => setStep('checkout')} className="btn-primary mt-4 w-full">
                Continuar pedido
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  )
}
