import { createPortal } from 'react-dom'
import { Menu, ShoppingBag, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCart } from '../../context/CartContext'
import { useUi } from '../../context/UiContext'
import { navLinks } from '../../data/navigation'
import { store } from '../../data/store'
import { useDialog } from '../../hooks/useDialog'
import { useScrolled } from '../../hooks/useScrolled'
import { getOpenStatus } from '../../lib/hours'
import { defaultGreeting, whatsappLink } from '../../lib/whatsapp'
import { InstagramIcon, WhatsAppIcon } from '../ui/BrandIcons'
import { Logo } from '../ui/Logo'
import { DemoBanner } from './DemoBanner'

export function CartButton({ className = '' }: { className?: string }) {
  const { totals, open } = useCart()
  const { bump } = useUi()
  const n = totals.itemCount
  return (
    <button
      type="button"
      onClick={open}
      className={`relative grid h-10 w-10 xs:h-11 xs:w-11 place-items-center text-white transition hover:text-brand-red ${className}`}
      aria-label={n ? `Abrir carrinho, ${n} ${n === 1 ? 'item' : 'itens'}` : 'Abrir carrinho, vazio'}
    >
      <ShoppingBag key={bump} className={`h-6 w-6 ${bump ? 'cart-bump' : ''}`} strokeWidth={2} />
      {n > 0 && (
        <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-extrabold tabular-nums text-brand-ink ring-2 ring-brand-ink">
          {n}
        </span>
      )}
    </button>
  )
}

export function OpenBadge({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setTick((n) => n + 1), 60_000)
    return () => window.clearInterval(t)
  }, [])
  // recalculado a cada render: reflete na hora a abertura/fechamento feita no painel
  const status = getOpenStatus()
  return (
    <span className={`inline-flex items-center gap-1.5 xs:gap-2 text-xs font-semibold ${className}`} role="status">
      <span className={`status-dot ${status.open ? 'status-dot-open' : 'status-dot-closed'}`} aria-hidden="true" />
      {compact ? (
        <span>
          {status.open ? 'Aberto' : 'Fechado'}
          <span className="hidden min-[375px]:inline"> agora</span>
        </span>
      ) : (
        status.label
      )}
    </span>
  )
}

export function Header() {
  const scrolled = useScrolled()
  const [menuOpen, setMenuOpen] = useState(false)
  const panelRef = useDialog<HTMLDivElement>(menuOpen, () => setMenuOpen(false))

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled || menuOpen ? 'border-b border-white/10 bg-brand-ink/95 backdrop-blur' : 'bg-transparent'
      }`}
    >
      {!scrolled && !menuOpen && <DemoBanner />}
      <div className="container-x flex h-[68px] items-center justify-between gap-2 sm:gap-4">
        <div className="flex min-w-0 items-center gap-2 xs:gap-2.5 sm:gap-4 xl:shrink-0">
          <a href="#inicio" className="shrink-0" aria-label={`${store.fullName} — início`}>
            <Logo className="h-5 min-[360px]:h-6 xs:h-7 sm:h-8" />
          </a>
          <OpenBadge
            compact
            className="whitespace-nowrap rounded-full bg-white/[0.06] px-1.5 py-1 text-[10px] xs:px-2.5 xs:text-[11px] text-white ring-1 ring-white/15 sm:text-xs"
          />
        </div>

        <nav aria-label="Principal" className="hidden xl:block">
          <ul className="flex items-center gap-5 2xl:gap-7">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="whitespace-nowrap text-[13px] font-bold uppercase tracking-[0.1em] text-white/80 transition hover:text-white">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <a
            href={store.instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-11 w-11 place-items-center text-white transition hover:text-brand-red sm:grid"
            aria-label="Instagram da Mordidela (abre em nova aba)"
          >
            <InstagramIcon className="h-[22px] w-[22px]" />
          </a>
          <a href="#cardapio" className="btn-primary ml-1 hidden min-h-[42px] whitespace-nowrap px-5 text-xs md:inline-flex">
            Pedir agora
          </a>
          <CartButton />
          <button
            type="button"
            className="grid h-10 w-10 place-items-center text-white xs:h-11 xs:w-11 xl:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && createPortal(
        <div
          id="mobile-menu"
          ref={panelRef}
          className="backdrop-enter fixed inset-x-0 bottom-0 top-[68px] z-40 flex flex-col overflow-y-auto bg-brand-ink px-4 pb-8 pt-6 xl:hidden"
        >
          <nav aria-label="Menu móvel">
            <ul>
              {navLinks.map((l, i) => (
                <li key={l.href} className="border-b border-white/10">
                  <a
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-baseline gap-4 py-4 font-display text-4xl uppercase text-white transition hover:text-brand-red"
                  >
                    <span className="font-sans text-xs font-bold text-brand-red">0{i + 1}</span>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto space-y-3 pt-8">
            <OpenBadge className="text-white/70" />
            <a href={whatsappLink(defaultGreeting)} target="_blank" rel="noopener noreferrer" className="btn-primary w-full">
              <WhatsAppIcon /> Falar no WhatsApp
            </a>
            <a href={store.instagram.url} target="_blank" rel="noopener noreferrer" className="btn-outline w-full">
              <InstagramIcon /> {store.instagram.handle}
            </a>
          </div>
        </div>,
        document.body,
      )}
    </header>
  )
}
