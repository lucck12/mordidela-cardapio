import { formatBRL } from '../../lib/format'
import type { Product } from '../../types/menu'

/** Preço com "a partir de" e preço anterior riscado quando houver promoção. */
export function Price({ product, className = '', fromClassName = '' }: { product: Product; className?: string; fromClassName?: string }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      {product.priceFrom && <span className={`text-[11px] font-semibold uppercase tracking-wider opacity-70 ${fromClassName}`}>a partir de</span>}
      {product.originalPrice && (
        <s className="text-sm font-semibold opacity-60" aria-label={`de ${formatBRL(product.originalPrice)}`}>
          {formatBRL(product.originalPrice)}
        </s>
      )}
      <span className={`tabular-nums ${className}`}>
        {product.originalPrice && <span className="sr-only">por </span>}
        {formatBRL(product.price)}
      </span>
    </span>
  )
}
