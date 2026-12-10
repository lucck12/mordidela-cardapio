import { asset } from '../../lib/appPath'
import { ImagePlus, LoaderCircle, Plus, Trash2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { ProductRow } from '../../lib/backend/types'
import { parseMoney } from '../../lib/format'
import { friendlyError, requireSupabase } from '../../lib/supabase'
import { Button, Drawer, Field, Switch, inputCls, useToast } from '../ui'
import { slugId, uploadProductImage, type Catalog } from './useCatalog'

type Form = {
  name: string
  description: string
  category_id: string
  price: string
  price_from: boolean
  original_price: string
  serves: string
  image_url: string
  image_alt: string
  featured: boolean
  active: boolean
  available: boolean
  is_combo: boolean
  combo_items: string[]
  promo_conditions: string
  ingredients: string
  removable: string
  groups: string[]
}

const money = (n: number | null | undefined) => (n === null || n === undefined ? '' : n.toFixed(2).replace('.', ','))
const list = (s: string) =>
  s
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean)

export function ProductForm({ catalog, product, combo, onClose, onSaved }: { catalog: Catalog; product: ProductRow | null; combo?: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const defaultCat = combo ? (catalog.categories.find((c) => c.id === 'combos')?.id ?? catalog.categories[0]?.id) : catalog.categories[0]?.id
  const [f, setF] = useState<Form>(() => ({
    name: product?.name ?? '',
    description: product?.description ?? '',
    category_id: product?.category_id ?? defaultCat ?? '',
    price: money(product?.price),
    price_from: product?.price_from ?? false,
    original_price: money(product?.original_price),
    serves: product?.serves ? String(product.serves) : '',
    image_url: product?.image_url ?? '',
    image_alt: product?.image_alt ?? '',
    featured: product?.featured ?? false,
    active: product?.active ?? true,
    available: product?.available ?? true,
    is_combo: product?.is_combo ?? Boolean(combo),
    combo_items: product?.combo_items ?? [],
    promo_conditions: product?.promo_conditions ?? '',
    ingredients: (product?.ingredients ?? []).join(', '),
    removable: (product?.removable_ingredients ?? []).join(', '),
    groups: product ? catalog.links.filter((l) => l.product_id === product.id).map((l) => l.group_id) : [],
  }))
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [comboInput, setComboInput] = useState('')

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }))

  const pickImage = async (file?: File) => {
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadProductImage(file)
      setF((x) => ({ ...x, image_url: url, image_alt: x.image_alt || x.name }))
      toast('success', 'Foto enviada. Salve o produto para aplicar.')
    } catch (e) {
      toast('error', friendlyError(e, 'Não foi possível enviar a foto.'))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const validate = () => {
    const e: typeof errors = {}
    if (!f.name.trim()) e.name = 'Informe o nome.'
    else if (f.name.trim().length > 120) e.name = 'Use no máximo 120 caracteres.'
    if (f.description.trim().length > 1000) e.description = 'Descrição muito longa (máximo 1000 caracteres).'
    const price = parseMoney(f.price)
    if (!f.price.trim() || Number.isNaN(price) || price < 0 || price > 9999) e.price = 'Informe um preço válido (ex.: 29,90).'
    if (f.original_price.trim()) {
      const op = parseMoney(f.original_price)
      if (Number.isNaN(op) || op <= price) e.original_price = 'O preço anterior precisa ser maior que o atual.'
    }
    if (!f.category_id) e.category_id = 'Escolha a categoria.'
    if (f.serves && (Number(f.serves) < 1 || Number(f.serves) > 50)) e.serves = 'Entre 1 e 50.'
    setErrors(e)
    return !Object.keys(e).length
  }

  const save = async () => {
    if (!validate()) return
    setSaving(true)
    const sb = requireSupabase()
    const row = {
      name: f.name.trim(),
      description: f.description.trim(),
      category_id: f.category_id,
      price: parseMoney(f.price),
      price_from: f.price_from,
      original_price: f.original_price.trim() ? parseMoney(f.original_price) : null,
      serves: f.serves ? Number(f.serves) : null,
      image_url: f.image_url.trim() || null,
      image_alt: f.image_url.trim() ? f.image_alt.trim() || f.name.trim() : null,
      featured: f.featured,
      active: f.active,
      available: f.available,
      is_combo: f.is_combo,
      combo_items: f.is_combo ? f.combo_items : [],
      promo_conditions: f.promo_conditions.trim() || null,
      ingredients: list(f.ingredients),
      removable_ingredients: list(f.removable),
    }
    try {
      let id = product?.id
      if (product) {
        const { error } = await sb.from('products').update(row).eq('id', product.id)
        if (error) throw error
      } else {
        const sort = Math.max(0, ...catalog.products.filter((p) => p.category_id === f.category_id).map((p) => p.sort)) + 10
        id = `${slugId(f.name)}-${Math.random().toString(36).slice(2, 6)}`
        const { error } = await sb.from('products').insert({ ...row, id, sort })
        if (error) throw error
      }
      // grupos de adicionais
      const before = new Set(catalog.links.filter((l) => l.product_id === id).map((l) => l.group_id))
      const add = f.groups.filter((g) => !before.has(g))
      const del = [...before].filter((g) => !f.groups.includes(g))
      if (add.length) {
        const { error } = await sb.from('product_option_groups').insert(add.map((group_id) => ({ product_id: id, group_id, sort: f.groups.indexOf(group_id) * 10 })))
        if (error) throw error
      }
      if (del.length) {
        const { error } = await sb.from('product_option_groups').delete().eq('product_id', id!).in('group_id', del)
        if (error) throw error
      }
      toast('success', product ? 'Produto atualizado.' : 'Produto cadastrado.')
      onSaved()
    } catch (e) {
      toast('error', friendlyError(e, 'Não foi possível salvar o produto.'))
    } finally {
      setSaving(false)
    }
  }

  const addComboItem = () => {
    const v = comboInput.trim()
    if (!v) return
    set('combo_items', [...f.combo_items, v])
    setComboInput('')
  }

  return (
    <Drawer
      open
      onClose={onClose}
      width="max-w-2xl"
      title={product ? `Editar ${product.is_combo ? 'combo' : 'produto'}` : f.is_combo ? 'Novo combo' : 'Novo produto'}
      subtitle={product?.name}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" loading={saving} onClick={save} disabled={uploading}>
            Salvar
          </Button>
        </div>
      }
    >
      <div className="space-y-6 p-5">
        {/* Foto */}
        <div className="flex flex-wrap items-start gap-4">
          <div className="relative grid h-32 w-32 shrink-0 place-items-center overflow-hidden rounded-lg border border-dashed border-black/20 bg-white">
            {f.image_url ? <img src={asset(f.image_url)} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-8 w-8 text-black/25" aria-hidden="true" />}
            {uploading && (
              <span className="absolute inset-0 grid place-items-center bg-white/80">
                <LoaderCircle className="h-6 w-6 animate-spin" aria-label="Enviando foto" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => pickImage(e.target.files?.[0])} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="dark" icon={<ImagePlus className="h-4 w-4" />} onClick={() => fileRef.current?.click()} loading={uploading}>
                {f.image_url ? 'Trocar foto' : 'Enviar foto'}
              </Button>
              {f.image_url && (
                <Button size="sm" variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => set('image_url', '')}>
                  Remover foto
                </Button>
              )}
            </div>
            <p className="text-xs text-black/50">JPG, PNG ou WebP. A foto é reduzida e otimizada automaticamente.</p>
            {f.image_url && (
              <Field label="Descrição da foto (acessibilidade)">
                <input className={inputCls} value={f.image_alt} onChange={(e) => set('image_alt', e.target.value)} placeholder="Ex.: Hambúrguer com cheddar derretido" />
              </Field>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nome" error={errors.name} htmlFor="pf-name">
              <input id="pf-name" data-autofocus className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={120} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Descrição" htmlFor="pf-desc">
              <textarea id="pf-desc" className={`${inputCls} resize-y`} rows={2} value={f.description} onChange={(e) => set('description', e.target.value)} maxLength={400} />
            </Field>
          </div>
          <Field label="Categoria" error={errors.category_id} htmlFor="pf-cat">
            <select id="pf-cat" className={inputCls} value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>
              {catalog.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Preço (R$)" error={errors.price} htmlFor="pf-price">
            <input id="pf-price" inputMode="decimal" className={inputCls} value={f.price} onChange={(e) => set('price', e.target.value)} placeholder="29,90" />
          </Field>
          <Field label="Preço anterior (promoção)" error={errors.original_price} hint="Opcional. Mostra “de R$ X por R$ Y”." htmlFor="pf-orig">
            <input id="pf-orig" inputMode="decimal" className={inputCls} value={f.original_price} onChange={(e) => set('original_price', e.target.value)} />
          </Field>
          <Field label="Serve quantas pessoas" error={errors.serves} hint="Opcional." htmlFor="pf-serves">
            <input id="pf-serves" type="number" min={1} max={50} className={inputCls} value={f.serves} onChange={(e) => set('serves', e.target.value)} />
          </Field>
        </div>

        <div className="grid gap-3 rounded-lg border border-black/[.08] bg-white p-4 sm:grid-cols-2">
          <Switch label="Ativo no cardápio" description="Desligado: o produto some do site." checked={f.active} onChange={(v) => set('active', v)} />
          <Switch label="Disponível" description="Desligado: aparece como indisponível." checked={f.available} onChange={(v) => set('available', v)} />
          <Switch label="Destaque" description="Aparece na seção de destaques." checked={f.featured} onChange={(v) => set('featured', v)} />
          <Switch label='Preço "a partir de"' description="O valor final depende de opções." checked={f.price_from} onChange={(v) => set('price_from', v)} />
          <Switch label="É um combo" description="Mostra os itens inclusos." checked={f.is_combo} onChange={(v) => set('is_combo', v)} />
        </div>

        {f.is_combo && (
          <div className="rounded-lg border border-brand-gold/40 bg-brand-gold/5 p-4">
            <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-black/65">Itens do combo</p>
            <ul className="mb-2 space-y-1.5">
              {f.combo_items.map((it, i) => (
                <li key={i} className="flex items-center gap-2 rounded bg-white px-3 py-1.5 text-sm">
                  <span className="flex-1">{it}</span>
                  <button type="button" aria-label={`Remover ${it}`} className="text-brand-wine" onClick={() => set('combo_items', f.combo_items.filter((_, k) => k !== i))}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <input
                className={inputCls}
                list="pf-products"
                value={comboInput}
                onChange={(e) => setComboInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addComboItem()
                  }
                }}
                placeholder="Ex.: Smash Mordibacon, Fritas, Refrigerante"
                aria-label="Novo item do combo"
              />
              <datalist id="pf-products">
                {catalog.products.filter((p) => !p.is_combo).map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
              <Button icon={<Plus className="h-4 w-4" />} onClick={addComboItem}>
                Incluir
              </Button>
            </div>
            <div className="mt-3">
              <Field label="Condições da promoção (opcional)">
                <input className={inputCls} value={f.promo_conditions} onChange={(e) => set('promo_conditions', e.target.value)} placeholder="Ex.: válido de terça a quinta" />
              </Field>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ingredientes" hint="Separe por vírgula." htmlFor="pf-ing">
            <textarea id="pf-ing" rows={2} className={`${inputCls} resize-y`} value={f.ingredients} onChange={(e) => set('ingredients', e.target.value)} />
          </Field>
          <Field label="Cliente pode retirar" hint="Ex.: Cebola, Picles. Separe por vírgula." htmlFor="pf-rem">
            <textarea id="pf-rem" rows={2} className={`${inputCls} resize-y`} value={f.removable} onChange={(e) => set('removable', e.target.value)} />
          </Field>
        </div>

        <div>
          <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-black/65">Adicionais e opções</p>
          {catalog.groups.length === 0 ? (
            <p className="text-sm text-black/50">Nenhum grupo cadastrado. Crie em Cardápio › Adicionais.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {catalog.groups.map((g) => {
                const n = catalog.options.filter((o) => o.group_id === g.id).length
                return (
                  <label key={g.id} className="flex cursor-pointer items-center gap-3 rounded-md border border-black/10 bg-white px-3 py-2.5 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-brand-red"
                      checked={f.groups.includes(g.id)}
                      onChange={(e) => set('groups', e.target.checked ? [...f.groups, g.id] : f.groups.filter((x) => x !== g.id))}
                    />
                    <span className="flex-1 font-semibold">{g.name}</span>
                    <span className="text-xs text-black/45">
                      {n} {n === 1 ? 'opção' : 'opções'}
                      {g.required ? ' · obrigatório' : ''}
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  )
}
