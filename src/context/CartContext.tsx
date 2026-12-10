import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react'
import { store } from '../data/store'
import { computeTotals, makeLineId, resolveLine, type CartLine, type ResolvedLine, type Selections, type Totals } from '../lib/pricing'
import { load, save } from '../lib/storage'
import { useCatalogVersion } from '../lib/backend/publicData'

const STORAGE_KEY = 'mordidela:cart:v1'
const MAX_QTY = 99

type Action =
  | { type: 'add'; line: Omit<CartLine, 'lineId'> }
  | { type: 'qty'; lineId: string; qty: number }
  | { type: 'remove'; lineId: string }
  | { type: 'clear' }

function reducer(state: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case 'add': {
      const { productId, selections, removed, notes, qty } = action.line
      const lineId = makeLineId(productId, selections, removed, notes)
      const existing = state.find((l) => l.lineId === lineId)
      if (existing) {
        return state.map((l) => (l.lineId === lineId ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
      }
      return [...state, { ...action.line, lineId, notes: notes.trim() }]
    }
    case 'qty':
      if (action.qty <= 0) return state.filter((l) => l.lineId !== action.lineId)
      return state.map((l) => (l.lineId === action.lineId ? { ...l, qty: Math.min(MAX_QTY, action.qty) } : l))
    case 'remove':
      return state.filter((l) => l.lineId !== action.lineId)
    case 'clear':
      return []
  }
}

/** Carrega do localStorage descartando itens que saíram do cardápio. */
function init(): CartLine[] {
  const raw = load<CartLine[]>(STORAGE_KEY, [])
  if (!Array.isArray(raw)) return []
  return raw
    .filter((l) => l && typeof l.productId === 'string' && Number.isFinite(l.qty) && l.qty > 0)
    .map((l) => resolveLine({ ...l, selections: l.selections ?? {}, removed: l.removed ?? [], notes: l.notes ?? '' }))
    .filter((l): l is ResolvedLine => l !== null)
    .map(({ lineId, productId, selections, removed, notes, qty }) => ({ lineId, productId, selections, removed, notes, qty }))
}

interface CartContextValue {
  lines: ResolvedLine[]
  totals: Totals
  isOpen: boolean
  open: () => void
  close: () => void
  add: (productId: string, opts?: { selections?: Selections; removed?: string[]; notes?: string; qty?: number }) => void
  setQty: (lineId: string, qty: number) => void
  remove: (lineId: string) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [raw, dispatch] = useReducer(reducer, undefined, init)
  const [isOpen, setOpen] = useState(false)

  useEffect(() => save(STORAGE_KEY, raw), [raw])

  // catálogo/loja podem mudar em tempo real (preço, disponibilidade, taxa)
  const catalogVersion = useCatalogVersion()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lines = useMemo(() => raw.map(resolveLine).filter((l): l is ResolvedLine => l !== null), [raw, catalogVersion])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const totals = useMemo(() => computeTotals(lines, store.delivery.fee), [lines, catalogVersion])

  const add = useCallback<CartContextValue['add']>((productId, opts = {}) => {
    dispatch({
      type: 'add',
      line: {
        productId,
        selections: opts.selections ?? {},
        removed: opts.removed ?? [],
        notes: opts.notes ?? '',
        qty: opts.qty ?? 1,
      },
    })
  }, [])

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      totals,
      isOpen,
      open: () => setOpen(true),
      close: () => setOpen(false),
      add,
      setQty: (lineId, qty) => dispatch({ type: 'qty', lineId, qty }),
      remove: (lineId) => dispatch({ type: 'remove', lineId }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [lines, totals, isOpen, add],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart deve ser usado dentro de <CartProvider>')
  return ctx
}
