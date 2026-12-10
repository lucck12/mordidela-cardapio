import { useEffect } from 'react'

let locks = 0

/** Trava a rolagem do body enquanto `active` (suporta vários modais). */
export function useBodyLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    locks++
    const sw = window.innerWidth - document.documentElement.clientWidth
    document.body.style.overflow = 'hidden'
    if (sw > 0) document.body.style.paddingRight = `${sw}px`
    return () => {
      locks--
      if (locks === 0) {
        document.body.style.overflow = ''
        document.body.style.paddingRight = ''
      }
    }
  }, [active])
}
