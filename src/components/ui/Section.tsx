import type { ReactNode } from 'react'
import { useReveal } from '../../hooks/useReveal'

interface HeadingProps {
  eyebrow: string
  title: ReactNode
  id?: string
  intro?: ReactNode
  tone?: 'dark' | 'light'
  align?: 'left' | 'center'
  className?: string
}

export function SectionHeading({ eyebrow, title, id, intro, tone = 'dark', align = 'left', className = '' }: HeadingProps) {
  const ref = useReveal<HTMLDivElement>()
  const isLight = tone === 'light'
  return (
    <div ref={ref} className={`reveal ${align === 'center' ? 'mx-auto text-center' : ''} max-w-3xl ${className}`}>
      <p className={`eyebrow ${isLight ? 'text-brand-wine' : 'text-brand-red'}`}>{eyebrow}</p>
      <h2 id={id} className={`h-display mt-3 text-[44px] sm:text-6xl lg:text-7xl ${isLight ? 'text-brand-ink' : 'text-white'}`}>
        {title}
      </h2>
      {intro && (
        <p className={`mt-4 max-w-xl text-[15px] leading-relaxed sm:text-base ${align === 'center' ? 'mx-auto' : ''} ${isLight ? 'text-black/70' : 'text-white/70'}`}>
          {intro}
        </p>
      )}
    </div>
  )
}

export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  )
}
