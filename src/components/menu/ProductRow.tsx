import { Plus, Star } from 'lucide-react'
import { useCart } from '../../context/CartContext'
import { useUi } from '../../context/UiContext'
import { canQuickAdd } from '../../lib/addToCart'
import { Price } from '../ui/Price'
import type { Product } from '../../types/menu'
import { PhotoSlot } from '../ui/PhotoSlot'

export function ProductRow({ product }: { product: Product }) {
  const { add } = useCart()
  const { openProduct, notify } = useUi()
  const disabled = !product.available

  const handleAdd = () => {
    if (canQuickAdd(product)) {
      add(product.id)
      notify(`${product.name} adicionado ao pedido`)
    } else {
      openProduct(product)
    }
  }

  return (
    <article
      className={`group relative flex gap-4 border-b border-black/10 py-5 sm:gap-5 ${disabled ? 'opacity-55' : ''}`}
      aria-labelledby={`p-${product.id}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {product.featured && (
            <span className="inline-flex items-center gap-1 bg-brand-ink px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-gold">
              <Star className="h-3 w-3 fill-current" aria-hidden="true" /> Destaque
            </span>
          )}
          {product.provisional && <span className="tag-provisional-light">Descrição a confirmar</span>}
          {product.originalPrice && <span className="bg-brand-red px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-ink">Promoção</span>}
          {disabled && <span className="bg-black/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black/70">Indisponível</span>}
        </div>
        <h4 id={`p-${product.id}`} className="mt-1.5 text-[16px] font-extrabold uppercase leading-tight [overflow-wrap:anywhere] xs:text-[17px] tracking-wide text-brand-ink">
          <button
            type="button"
            onClick={() => openProduct(product)}
            className="text-left uppercase after:absolute after:inset-0 after:content-[''] hover:text-brand-wine focus-visible:outline-none"
          >
            {product.name}
          </button>
        </h4>
        {product.description && <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-black/65">{product.description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-base font-extrabold text-brand-ink"><Price product={product} /></span>
          {product.optionGroups?.length ? <span className="whitespace-nowrap text-xs font-medium text-black/50">personalizável</span> : null}
          {product.serves && product.serves > 1 ? <span className="whitespace-nowrap text-xs font-medium text-black/50">serve {product.serves}</span> : null}
        </div>
      </div>

      <div className="relative h-[88px] w-[88px] shrink-0 xs:h-[104px] xs:w-[104px] overflow-hidden sm:h-[124px] sm:w-[124px]">
        <PhotoSlot image={product.image} label="Sem foto" tone="light" className="transition duration-500 group-hover:scale-105" />
        <button
          type="button"
          onClick={handleAdd}
          disabled={disabled}
          className="absolute bottom-0 right-0 z-10 grid h-11 w-11 place-items-center bg-brand-red text-brand-ink transition hover:bg-brand-ink hover:text-white disabled:bg-black/20"
          aria-label={disabled ? `${product.name} indisponível` : `Adicionar ${product.name} ao pedido`}
        >
          <Plus className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </div>
    </article>
  )
}
