import { CircleCheck } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useUi } from '../../context/UiContext'

export function Toast() {
  const { toast } = useUi()
  const { open, isOpen } = useCart()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[150px] z-[70] flex justify-center px-4 md:bottom-28" aria-live="polite" role="status">
      {toast && !isOpen && (
        <div key={toast.id} className="toast-enter pointer-events-auto flex max-w-md items-center gap-3 bg-white px-4 py-3 text-sm font-semibold text-brand-ink shadow-2xl shadow-black/40">
          <CircleCheck className="h-5 w-5 shrink-0 text-[#1f8a3a]" aria-hidden="true" />
          <span className="min-w-0 flex-1">{toast.message}</span>
          <button type="button" onClick={open} className="hidden shrink-0 text-xs font-extrabold uppercase tracking-wider text-brand-wine underline underline-offset-4 xs:inline md:inline">
            Ver carrinho
          </button>
        </div>
      )}
    </div>
  )
}
