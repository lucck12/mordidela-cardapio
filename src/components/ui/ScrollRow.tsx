import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Faixa com rolagem lateral que funciona em qualquer aparelho:
 * dedo (celular), roda do mouse, arrastar com o mouse e setas nas pontas.
 */
export function ScrollRow({ children, className = '', wrapperClassName = '', label, activeKey }: { children: ReactNode; className?: string; wrapperClassName?: string; label: string; activeKey?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)

  const update = () => {
    const el = ref.current
    if (!el) return
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    // roda do mouse vertical vira rolagem lateral
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) {
        const max = el.scrollWidth - el.clientWidth
        const next = Math.max(0, Math.min(max, el.scrollLeft + e.deltaY))
        if (next !== el.scrollLeft) {
          e.preventDefault()
          el.scrollLeft = next
        }
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      ro.disconnect()
      el.removeEventListener('wheel', onWheel)
    }
  }, [])

  // mantém a categoria escolhida visível
  useEffect(() => {
    const el = ref.current
    const active = el?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!el || !active) return
    const a = active.offsetLeft - el.offsetLeft
    if (a < el.scrollLeft || a + active.offsetWidth > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: a - el.clientWidth / 2 + active.offsetWidth / 2, behavior: 'smooth' })
    }
  }, [activeKey])

  const by = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: 'smooth' })

  const arrow = 'absolute top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 place-items-center bg-brand-ink text-white shadow-lg transition hover:bg-brand-red sm:grid'

  return (
    <div className={`relative ${wrapperClassName}`}>
      <div
        ref={ref}
        onScroll={update}
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || !ref.current) return
          drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d || !ref.current) return
          const dx = e.clientX - d.x
          if (Math.abs(dx) > 5) d.moved = true
          if (d.moved) ref.current.scrollLeft = d.left - dx
        }}
        onPointerUp={() => {
          // solta no próximo ciclo para o clique de arraste não selecionar a categoria
          setTimeout(() => (drag.current = null), 0)
        }}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault()
            e.stopPropagation()
          }
        }}
        role="tablist"
        aria-label={label}
        className={`no-scrollbar flex cursor-grab overflow-x-auto overscroll-x-contain active:cursor-grabbing ${className}`}
        style={{ touchAction: 'pan-x pan-y', WebkitOverflowScrolling: 'touch' }}
      >
        {children}
      </div>
      {/* sombras indicando que há mais itens */}
      <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-brand-paper to-transparent transition-opacity ${edges.left ? 'opacity-100' : 'opacity-0'}`} />
      <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-brand-paper to-transparent transition-opacity ${edges.right ? 'opacity-100' : 'opacity-0'}`} />
      {edges.left && (
        <button type="button" onClick={() => by(-1)} className={`${arrow} left-0`} aria-label="Ver categorias anteriores">
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {edges.right && (
        <button type="button" onClick={() => by(1)} className={`${arrow} right-0`} aria-label="Ver mais categorias">
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
