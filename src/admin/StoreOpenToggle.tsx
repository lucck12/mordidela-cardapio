import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { friendlyError, requireSupabase } from '../lib/supabase'
import type { OpenMode } from '../data/store'
import type { StoreSettingsRow } from '../lib/backend/types'
import { useOrders } from './orders/OrdersProvider'
import { useToast } from './ui'
import { applyStore } from '../data/store'
import { settingsToStore } from '../lib/backend/publicData'
import { getOpenStatus } from '../lib/hours'

/** Botão do topo: loja aberta/fechada, com troca rápida. */
export function StoreOpenToggle() {
  const { settings, setSettings } = useOrders()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [, tick] = useState(0)

  useEffect(() => {
    const t = window.setInterval(() => tick((n) => n + 1), 60_000)
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('click', close)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('click', close)
    }
  }, [])

  if (!settings) return null
  // reaproveita a regra do site para saber se está aberta agora
  applyStore(settingsToStore(settings))
  const status = getOpenStatus()

  const set = async (mode: OpenMode) => {
    setOpen(false)
    if (mode === settings.open_mode) return
    setBusy(true)
    const { data, error } = await requireSupabase().from('store_settings').update({ open_mode: mode }).eq('id', 1).select('*').single()
    setBusy(false)
    if (error) return toast('error', friendlyError(error))
    setSettings(data as StoreSettingsRow)
    toast('success', mode === 'open' ? 'Loja aberta para pedidos.' : mode === 'closed' ? 'Loja fechada: o cardápio não aceita pedidos.' : 'Loja seguindo o horário de funcionamento.')
  }

  const options: { mode: OpenMode; title: string; text: string }[] = [
    { mode: 'auto', title: 'Seguir horário', text: 'Abre e fecha sozinha conforme o horário cadastrado.' },
    { mode: 'open', title: 'Abrir agora', text: 'Aceita pedidos mesmo fora do horário.' },
    { mode: 'closed', title: 'Fechar agora', text: 'Para de receber pedidos imediatamente.' },
  ]

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-xs font-extrabold uppercase tracking-wide transition ${
          status.open ? 'border-[#1F8A3A]/30 bg-[#1F8A3A]/10 text-[#156a2c]' : 'border-brand-wine/30 bg-brand-wine/10 text-brand-wine'
        }`}
      >
        <span className={`h-2 w-2 rounded-full ${status.open ? 'bg-[#1F8A3A]' : 'bg-brand-wine'}`} aria-hidden="true" />
        {status.open ? 'Aberta' : 'Fechada'}
        {settings.open_mode !== 'auto' && <span className="hidden font-semibold normal-case tracking-normal opacity-70 sm:inline">(manual)</span>}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && (
        <div role="menu" className="adm-pop absolute right-0 top-12 z-40 w-72 overflow-hidden rounded-lg border border-black/10 bg-white shadow-2xl">
          {options.map((o) => (
            <button
              key={o.mode}
              type="button"
              role="menuitemradio"
              aria-checked={settings.open_mode === o.mode}
              onClick={() => set(o.mode)}
              className={`block w-full px-4 py-3 text-left hover:bg-black/[.03] ${settings.open_mode === o.mode ? 'bg-brand-red/[.06]' : ''}`}
            >
              <span className="flex items-center justify-between text-sm font-bold">
                {o.title}
                {settings.open_mode === o.mode && <span className="text-[10px] font-extrabold uppercase text-brand-red">atual</span>}
              </span>
              <span className="text-xs text-black/55">{o.text}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
