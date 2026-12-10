import { useCart } from '../../context/CartContext'
import { formatBRL } from '../../lib/format'
import type { ResolvedLine } from '../../lib/pricing'
import { PhotoSlot } from '../ui/PhotoSlot'
import { QtyStepper } from '../ui/QtyStepper'

export function CartLineItem({ line }: { line: ResolvedLine }) {
  const { setQty, remove } = useCart()
  const { product } = line
  return (
    <li className="flex gap-3 py-4">
      <div className="h-16 w-16 shrink-0 overflow-hidden">
        <PhotoSlot image={product.image} label="Foto" tone="light" className="!p-1 [&>span]:hidden" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 text-[13px] font-extrabold uppercase leading-tight tracking-wide [overflow-wrap:anywhere] xs:text-base">{product.name}</p>
          <p className="shrink-0 font-extrabold tabular-nums">{formatBRL(line.total)}</p>
        </div>
        <ul className="mt-1 space-y-0.5 text-[13px] leading-snug text-black/65">
          {line.options.map((o) => (
            <li key={`${o.groupId}-${o.id}`}>
              + {o.name}
              {o.price ? <span className="tabular-nums"> ({formatBRL(o.price)})</span> : null}
            </li>
          ))}
          {line.removed.map((r) => (
            <li key={r}>− Sem {r}</li>
          ))}
          {line.notes && <li className="italic">Obs.: {line.notes}</li>}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-3">
          <QtyStepper value={line.qty} onChange={(n) => setQty(line.lineId, n)} label={product.name} size="sm" removable />
          <div className="flex items-center gap-3">
            {line.qty > 1 && <span className="text-xs tabular-nums text-black/50">{formatBRL(line.unitPrice)} cada</span>}
            <button type="button" onClick={() => remove(line.lineId)} className="text-xs font-bold uppercase tracking-wider text-black/55 underline-offset-4 hover:text-brand-wine hover:underline">
              Remover
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}
