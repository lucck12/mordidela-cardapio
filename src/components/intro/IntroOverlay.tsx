import { useEffect, useState } from 'react'
import { store } from '../../data/store'

const DURATION = 1150 // faixa + logo (ms); depois a cortina sobe em 0,5s (~1,6s no total)
const SEEN_KEY = 'mordidela:intro-visto'

/**
 * Abertura curta: uma faixa vermelha atravessa a tela na diagonal revelando a
 * logo da Mordidela; em seguida a cortina sobe e mostra o site. Toca uma vez por
 * sessão, pode ser pulada e não aparece para quem prefere movimento reduzido.
 */
export function IntroOverlay() {
  // decidido uma única vez: depois de marcar "visto" na sessão, a abertura não pode se cancelar sozinha
  const [skip] = useState(() => {
    if (typeof window === 'undefined') return true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
    try {
      return sessionStorage.getItem(SEEN_KEY) === '1'
    } catch {
      return false
    }
  })
  const [phase, setPhase] = useState<'play' | 'leave' | 'done'>(skip ? 'done' : 'play')

  useEffect(() => {
    if (skip) return
    document.documentElement.classList.add('intro-lock')
    const t1 = window.setTimeout(() => setPhase((p) => (p === 'done' ? p : 'leave')), DURATION)
    const t2 = window.setTimeout(() => setPhase('done'), DURATION + 520)
    try {
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch {
      /* ignore */
    }
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      document.documentElement.classList.remove('intro-lock')
    }
  }, [skip])

  useEffect(() => {
    if (phase === 'done') document.documentElement.classList.remove('intro-lock')
  }, [phase])

  if (phase === 'done') return null

  return (
    <div
      className={`intro ${phase === 'leave' ? 'intro-leave' : ''}`}
      role="presentation"
      onClick={() => setPhase('done')}
    >
      <div className="intro-sweep" aria-hidden="true" />
      <div className="intro-brand" aria-hidden="true">
        {store.logo ? (
          <img className="intro-logo" src={store.logo.src} alt="" width={store.logo.width} height={store.logo.height} />
        ) : (
          <span className="intro-logo h-display text-center text-7xl text-white">{store.name}</span>
        )}
        <span className="intro-tag">
          {store.segment} · {store.address.city}
        </span>
      </div>
    </div>
  )
}
