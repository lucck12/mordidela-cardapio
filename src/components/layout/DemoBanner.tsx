import { TriangleAlert } from 'lucide-react'
import { hasProvisionalMenu } from '../../data/menu'
import { store } from '../../data/store'

/**
 * Aviso de pré-visualização. Lista só o que ainda falta confirmar e some
 * sozinho quando tudo estiver confirmado em `src/data/`.
 */
export function DemoBanner() {
  const pending = [
    hasProvisionalMenu && 'cardápio',
    !store.whatsapp.confirmed && 'WhatsApp',
    store.paymentMethods.some((p) => p.provisional) && 'formas de pagamento',
  ].filter(Boolean) as string[]
  if (!pending.length) return null
  const list = pending.length > 1 ? `${pending.slice(0, -1).join(', ')} e ${pending.at(-1)}` : pending[0]
  return (
    <div className="relative z-[41] bg-brand-gold px-4 py-1.5 text-center text-[12px] font-semibold leading-snug text-brand-ink">
      <TriangleAlert className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px" aria-hidden="true" />
      Pré-visualização: {list} a confirmar com a Mordidela.
    </div>
  )
}
