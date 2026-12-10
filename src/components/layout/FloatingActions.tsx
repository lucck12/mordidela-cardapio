import { ShoppingBag } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { formatBRL } from '../../lib/format'
import { defaultGreeting, whatsappLink } from '../../lib/whatsapp'
import { WhatsAppIcon } from '../ui/BrandIcons'

/**
 * Mobile: barra fixa "Ver carrinho" quando há itens.
 * Sempre: botão flutuante do WhatsApp (sobe quando a barra aparece).
 */
export function FloatingActions() {
  const { totals, open, isOpen } = useCart()
  const hasItems = totals.itemCount > 0
  if (isOpen) return null
  return (
    <>
      {hasItems && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-brand-ink/95 p-3 backdrop-blur md:hidden" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>
          <button type="button" onClick={open} className="btn-primary w-full justify-between whitespace-nowrap px-4 xs:px-6">
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              Ver carrinho
              <span className="grid h-6 min-w-6 place-items-center rounded-full bg-brand-ink px-1.5 text-xs text-white tabular-nums">{totals.itemCount}</span>
            </span>
            <span className="tabular-nums">{formatBRL(totals.subtotal)}</span>
          </button>
        </div>
      )}
      <a
        href={whatsappLink(defaultGreeting)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar com a Mordidela no WhatsApp (abre em nova aba)"
        className={`fixed right-4 z-30 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/40 transition hover:scale-105 md:bottom-6 md:right-6 ${hasItems ? 'bottom-[88px]' : 'bottom-4'}`}
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>
    </>
  )
}
