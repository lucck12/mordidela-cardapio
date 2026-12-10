import { CircleCheckBig, ExternalLink } from 'lucide-react'
import { store } from '../../data/store'
import { trackingPath } from '../../lib/backend/orders'
import type { PlaceOrderResult } from '../../lib/backend/types'
import { formatBRL } from '../../lib/format'
import { whatsappLink } from '../../lib/whatsapp'
import { WhatsAppIcon } from '../ui/BrandIcons'

/** Pedido gravado no sistema: mostra o número e o link de acompanhamento. */
export function OrderPlaced({ result, onDone }: { result: PlaceOrderResult; onDone: () => void }) {
  const link = trackingPath(result.tracking_token)
  const absolute = new URL(link, window.location.href).href
  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-8 py-8 text-center">
      <span className="grid h-20 w-20 place-items-center bg-brand-red text-white">
        <CircleCheckBig className="h-10 w-10" aria-hidden="true" />
      </span>
      <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.2em] text-black/55">Pedido recebido</p>
      <p className="font-display text-6xl leading-none">#{result.number}</p>
      <p className="mt-4 max-w-xs text-sm leading-relaxed text-black/70">
        A Mordidela já recebeu seu pedido e vai confirmar em instantes. Total de <strong>{formatBRL(Number(result.total))}</strong>
        {result.delivery_fee_pending ? ' + taxa de entrega (informada pela loja)' : ''}.
      </p>
      <div className="mt-8 grid w-full max-w-xs gap-3">
        <a href={link} className="btn-primary" onClick={onDone}>
          Acompanhar pedido
        </a>
        <a
          href={whatsappLink(`Olá, Mordidela! Acabei de fazer o pedido #${result.number} pelo site. Acompanhamento: ${absolute}`)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline-dark"
        >
          <WhatsAppIcon /> Falar com a loja <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <button type="button" onClick={onDone} className="text-sm font-bold underline underline-offset-4">
          Voltar ao site
        </button>
      </div>
      <p className="mt-6 text-xs text-black/50">Dúvidas? WhatsApp {store.whatsapp.display}</p>
    </div>
  )
}
