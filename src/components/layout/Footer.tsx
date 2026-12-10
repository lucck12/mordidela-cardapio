import { useState } from 'react'
import { navLinks } from '../../data/navigation'
import { fullAddress, mapsSearchUrl, store } from '../../data/store'
import { formatHour } from '../../lib/hours'
import { defaultGreeting, whatsappLink } from '../../lib/whatsapp'
import { InstagramIcon, WhatsAppIcon } from '../ui/BrandIcons'
import { Logo } from '../ui/Logo'
import { PrivacyDialog } from './PrivacyDialog'

/** Agrupa dias consecutivos com o mesmo horário: "Ter a Qui · 17h às 23h". */
function groupedHours() {
  const order = [2, 3, 4, 5, 6, 0, 1]
  const short = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
  const byDay = new Map(store.hours.map((h) => [h.day, h]))
  const groups: { days: number[]; text: string }[] = []
  for (const d of order) {
    const h = byDay.get(d)
    const text = h?.open && h.close ? `${formatHour(h.open)} às ${formatHour(h.close)}` : 'Fechado'
    const last = groups[groups.length - 1]
    if (last && last.text === text) last.days.push(d)
    else groups.push({ days: [d], text })
  }
  return groups.map((g) => ({
    label: g.days.length > 1 ? `${short[g.days[0]]} a ${short[g.days[g.days.length - 1]]}` : short[g.days[0]],
    text: g.text,
  }))
}

export function Footer() {
  const [privacy, setPrivacy] = useState(false)
  const year = new Date().getFullYear()
  return (
    <footer className="border-t-4 border-brand-red bg-brand-ink pb-28 pt-16 md:pb-10">
      <div className="container-x grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
            {store.fullName} · {store.segment} no Centro de {store.address.city} - {store.address.state}.
          </p>
          <div className="mt-6 flex gap-2">
            <a href={store.instagram.url} target="_blank" rel="noopener noreferrer" aria-label="Instagram (abre em nova aba)" className="grid h-11 w-11 place-items-center border border-white/20 transition hover:border-brand-red hover:bg-brand-red hover:text-brand-ink">
              <InstagramIcon />
            </a>
            <a href={whatsappLink(defaultGreeting)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp (abre em nova aba)" className="grid h-11 w-11 place-items-center border border-white/20 transition hover:border-brand-red hover:bg-brand-red hover:text-brand-ink">
              <WhatsAppIcon />
            </a>
          </div>
        </div>

        <nav aria-label="Rodapé">
          <p className="eyebrow text-brand-red">Navegue</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="text-white/70 transition hover:text-white">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="eyebrow text-brand-red">Contato</p>
          <ul className="mt-4 space-y-2.5 text-sm text-white/70">
            <li>
              <a href={whatsappLink(defaultGreeting)} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                WhatsApp {store.whatsapp.display}
              </a>
            </li>
            <li>
              <a href={store.instagram.url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {store.instagram.handle}
              </a>
            </li>
            <li>
              <a href={mapsSearchUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                <address className="not-italic">{fullAddress}</address>
              </a>
            </li>
          </ul>
        </div>

        <div>
          <p className="eyebrow text-brand-red">Horários</p>
          <dl className="mt-4 space-y-2.5 text-sm">
            {groupedHours().map((g) => (
              <div key={g.label} className="flex justify-between gap-4">
                <dt className="text-white/55">{g.label}</dt>
                <dd className="tabular-nums text-white/80">{g.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="container-x mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {year} {store.fullName}. Todos os direitos reservados.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <button type="button" onClick={() => setPrivacy(true)} className="self-start underline underline-offset-4 hover:text-white">
            Política de privacidade
          </button>
          <p>
            Desenvolvido por{' '}
            <a
              href="https://www.instagram.com/luccassherdy/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-white/75 underline-offset-4 hover:text-white hover:underline"
            >
              @luccassherdy
            </a>
          </p>
        </div>
      </div>
      <PrivacyDialog open={privacy} onClose={() => setPrivacy(false)} />
    </footer>
  )
}
