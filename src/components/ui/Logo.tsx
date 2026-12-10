import { store } from '../../data/store'

/**
 * Logotipo. Usa o arquivo oficial quando `store.logo` estiver preenchido.
 * Até lá, exibe o nome em texto simples como identificação provisória
 * (não é uma recriação do logotipo).
 */
export function Logo({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  if (store.logo) {
    return (
      <img
        src={store.logo.src}
        alt={store.logo.alt}
        width={store.logo.width}
        height={store.logo.height}
        className={`${/(^| )h-/.test(className) ? "" : "h-8 "}w-auto ${className}`}
      />
    )
  }
  return (
    <span className={`flex flex-col leading-none ${className}`}>
      <span className="font-display text-[26px] uppercase tracking-wide text-white">{store.name}</span>
      {!compact && (
        <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-[0.42em] text-brand-red">{store.complement}</span>
      )}
    </span>
  )
}
