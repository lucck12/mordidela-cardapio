import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Product } from '../types/menu'

interface Toast {
  id: number
  message: string
}

interface UiContextValue {
  /** Produto aberto no modal de detalhes/personalização. */
  activeProduct: Product | null
  openProduct: (p: Product) => void
  closeProduct: () => void
  toast: Toast | null
  notify: (message: string) => void
  /** Incrementa a cada item adicionado: usado para animar o ícone do carrinho. */
  bump: number
}

const UiContext = createContext<UiContextValue | null>(null)

export function UiProvider({ children }: { children: ReactNode }) {
  const [activeProduct, setActiveProduct] = useState<Product | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [bump, setBump] = useState(0)
  const timer = useRef<number | undefined>(undefined)

  const notify = useCallback((message: string) => {
    window.clearTimeout(timer.current)
    setToast({ id: Date.now(), message })
    setBump((b) => b + 1)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo(
    () => ({
      activeProduct,
      openProduct: setActiveProduct,
      closeProduct: () => setActiveProduct(null),
      toast,
      notify,
      bump,
    }),
    [activeProduct, toast, notify, bump],
  )

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useUi() {
  const ctx = useContext(UiContext)
  if (!ctx) throw new Error('useUi deve ser usado dentro de <UiProvider>')
  return ctx
}
