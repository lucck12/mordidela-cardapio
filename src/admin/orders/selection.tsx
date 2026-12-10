import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

const Ctx = createContext<{ selected: string | null; select: (id: string | null) => void }>({ selected: null, select: () => {} })
export const useOrderSelection = () => useContext(Ctx)

/** Qual pedido está aberto no painel lateral (acessível de qualquer tela). */
export function OrderSelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<string | null>(null)
  const select = useCallback((id: string | null) => setSelected(id), [])
  return <Ctx.Provider value={{ selected, select }}>{children}</Ctx.Provider>
}
