import { Minus, Plus, Trash2 } from 'lucide-react'

interface Props {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
  label: string
  size?: 'sm' | 'md'
  /** Mostra lixeira quando o valor chega ao mínimo (carrinho). */
  removable?: boolean
}

export function QtyStepper({ value, onChange, min = 1, max = 99, label, size = 'md', removable }: Props) {
  const s = size === 'sm' ? 'h-9 w-9' : 'h-12 w-12'
  const atMin = value <= min
  return (
    <div className="inline-flex items-center border border-black/15 bg-white text-brand-ink" role="group" aria-label={`Quantidade de ${label}`}>
      <button
        type="button"
        className={`${s} grid place-items-center transition hover:bg-black/5 disabled:opacity-30`}
        onClick={() => onChange(value - 1)}
        disabled={atMin && !removable}
        aria-label={atMin && removable ? `Remover ${label}` : `Diminuir quantidade de ${label}`}
      >
        {atMin && removable ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
      </button>
      <output className={`min-w-[2.25rem] text-center font-extrabold tabular-nums ${size === 'sm' ? 'text-sm' : 'text-base'}`} aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className={`${s} grid place-items-center transition hover:bg-black/5 disabled:opacity-30`}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Aumentar quantidade de ${label}`}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  )
}
