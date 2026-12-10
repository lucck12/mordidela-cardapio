import { Check, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useCart } from '../../context/CartContext'
import { useUi } from '../../context/UiContext'
import { useDialog } from '../../hooks/useDialog'
import { formatBRL } from '../../lib/format'
import { missingRequired, unitPrice, type Selections } from '../../lib/pricing'
import type { OptionGroup, Product } from '../../types/menu'
import { PhotoSlot } from '../ui/PhotoSlot'
import { Price } from '../ui/Price'
import { QtyStepper } from '../ui/QtyStepper'

const NOTES_MAX = 140

/** Modal de detalhes e personalização. Bottom sheet no celular, diálogo dividido no desktop. */
export function ProductModal() {
  const { activeProduct, closeProduct } = useUi()
  if (!activeProduct) return null
  return <ProductDialog key={activeProduct.id} product={activeProduct} onClose={closeProduct} />
}

function ProductDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { add } = useCart()
  const { notify } = useUi()
  const ref = useDialog<HTMLDivElement>(true, onClose)

  const [selections, setSelections] = useState<Selections>({})
  const [removed, setRemoved] = useState<string[]>([])
  const [notes, setNotes] = useState('')
  const [qty, setQty] = useState(1)
  const [showErrors, setShowErrors] = useState(false)

  const unit = useMemo(() => unitPrice(product, selections), [product, selections])
  const missing = useMemo(() => missingRequired(product, selections), [product, selections])

  const toggle = (group: OptionGroup, optionId: string) => {
    setSelections((prev) => {
      const current = prev[group.id] ?? []
      if (group.type === 'single') return { ...prev, [group.id]: [optionId] }
      if (current.includes(optionId)) return { ...prev, [group.id]: current.filter((id) => id !== optionId) }
      if (group.max && current.length >= group.max) return prev
      return { ...prev, [group.id]: [...current, optionId] }
    })
  }

  const submit = () => {
    if (missing.length) {
      setShowErrors(true)
      document.getElementById(`group-${missing[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    add(product.id, { selections, removed, notes, qty })
    notify(`${qty > 1 ? `${qty}x ` : ''}${product.name} adicionado ao pedido`)
    onClose()
  }

  const titleId = `modal-title-${product.id}`

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="presentation">
      <div className="backdrop-enter absolute inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="sheet-enter relative flex max-h-[92svh] w-full flex-col overflow-hidden bg-white text-brand-ink sm:max-h-[88vh] sm:max-w-4xl md:flex-row"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center bg-white/95 text-brand-ink shadow transition hover:bg-brand-ink hover:text-white"
          aria-label="Fechar detalhes do produto"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative aspect-[4/3] w-full shrink-0 md:aspect-auto md:w-[44%]">
          <PhotoSlot image={product.image} label="Foto do produto a enviar" tone="dark" priority />
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-6 sm:px-8 sm:pt-8">
            <div className="flex flex-wrap items-center gap-2">
              {product.provisional && <span className="tag-provisional-light">Descrição a confirmar</span>}
            </div>
            <h2 id={titleId} className="h-display mt-2 pr-12 text-4xl sm:text-5xl">
              {product.name}
            </h2>
            <p className="mt-2 text-xl font-extrabold">
              <Price product={product} />
            </p>
            {product.serves && <p className="mt-1 text-sm text-black/60">Serve {product.serves} {product.serves === 1 ? 'pessoa' : 'pessoas'}</p>}
            {product.description && <p className="mt-4 text-[15px] leading-relaxed text-black/70">{product.description}</p>}
            {product.priceFrom && (
              <p className="mt-3 text-xs text-black/55">Preço inicial. Opções e variações podem ser combinadas pelo WhatsApp na observação.</p>
            )}

            {product.ingredients.length > 0 && (
              <div className="mt-5">
                <h3 className="eyebrow text-black/55">Ingredientes</h3>
                <p className="mt-2 text-sm leading-relaxed">{product.ingredients.join(' · ')}</p>
              </div>
            )}

            {product.comboItems && product.comboItems.length > 0 && (
              <div className="mt-5">
                <h3 className="eyebrow text-black/55">O combo inclui</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {product.comboItems.map((i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-brand-wine" aria-hidden="true" /> {i}
                    </li>
                  ))}
                </ul>
                {product.promoConditions && <p className="mt-2 text-xs text-black/55">{product.promoConditions}</p>}
              </div>
            )}

            {product.optionGroups?.map((group) => {
              const selected = selections[group.id] ?? []
              const err = showErrors && missing.some((m) => m.id === group.id)
              const atMax = group.type === 'multiple' && !!group.max && selected.length >= group.max
              return (
                <fieldset key={group.id} id={`group-${group.id}`} className="mt-7">
                  <legend className="flex w-full items-center justify-between gap-3 bg-brand-paper px-3 py-2.5">
                    <span className="text-sm font-extrabold uppercase tracking-wide">{group.name}</span>
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${err ? 'text-brand-wine' : 'text-black/55'}`}>
                      {group.required ? 'Obrigatório' : group.max ? `Até ${group.max}` : 'Opcional'}
                    </span>
                  </legend>
                  {err && (
                    <p className="mt-2 text-sm font-semibold text-brand-wine" role="alert">
                      Escolha uma opção para continuar.
                    </p>
                  )}
                  <ul className="mt-1 divide-y divide-black/10">
                    {group.options.map((opt) => {
                      const checked = selected.includes(opt.id)
                      const disabled = !checked && atMax
                      return (
                        <li key={opt.id}>
                          <label className={`flex cursor-pointer items-center gap-3 py-3.5 ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}>
                            <input
                              type={group.type === 'single' ? 'radio' : 'checkbox'}
                              name={group.id}
                              checked={checked}
                              disabled={disabled}
                              onChange={() => toggle(group, opt.id)}
                              className="h-5 w-5 shrink-0 accent-brand-red"
                            />
                            <span className="flex-1 text-[15px]">{opt.name}</span>
                            <span className="text-sm font-bold tabular-nums text-black/70">{opt.price ? `+ ${formatBRL(opt.price)}` : 'Sem custo'}</span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                </fieldset>
              )
            })}

            {product.removableIngredients && product.removableIngredients.length > 0 && (
              <fieldset className="mt-7">
                <legend className="flex w-full items-center justify-between bg-brand-paper px-3 py-2.5">
                  <span className="text-sm font-extrabold uppercase tracking-wide">Retirar ingredientes</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-black/55">Opcional</span>
                </legend>
                <ul className="mt-1 divide-y divide-black/10">
                  {product.removableIngredients.map((ing) => (
                    <li key={ing}>
                      <label className="flex cursor-pointer items-center gap-3 py-3.5">
                        <input
                          type="checkbox"
                          checked={removed.includes(ing)}
                          onChange={() => setRemoved((r) => (r.includes(ing) ? r.filter((x) => x !== ing) : [...r, ing]))}
                          className="h-5 w-5 shrink-0 accent-brand-red"
                        />
                        <span className="flex-1 text-[15px]">Sem {ing}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}

            <div className="mt-7">
              <label htmlFor="item-notes" className="label">
                Alguma observação?
              </label>
              <textarea
                id="item-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, NOTES_MAX))}
                rows={2}
                maxLength={NOTES_MAX}
                placeholder="Ex.: molho à parte"
                className="field resize-none"
              />
              <p className="mt-1 text-right text-xs tabular-nums text-black/50">
                {notes.length}/{NOTES_MAX}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-black/10 bg-white px-5 py-4 sm:px-8" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
            <QtyStepper value={qty} onChange={setQty} label={product.name} />
            <button type="button" onClick={submit} disabled={!product.available} className="btn-primary flex-1 justify-between px-4 sm:px-6">
              <span className="whitespace-nowrap">{product.available ? 'Adicionar' : 'Indisponível'}</span>
              <span className="whitespace-nowrap tabular-nums">{formatBRL(unit * qty)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
