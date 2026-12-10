import { asset } from '../../lib/appPath'
import { ArrowDown, ArrowUp, EyeOff, ImageOff, Layers, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import type { CategoryRow, OptionGroupRow, OptionRow, ProductRow } from '../../lib/backend/types'
import { formatBRL } from '../../lib/format'
import { friendlyError, requireSupabase } from '../../lib/supabase'
import { ProductForm } from '../menu/ProductForm'
import { useCatalog, type Catalog } from '../menu/useCatalog'
import { Button, Card, EmptyState, ErrorState, Field, IconButton, Spinner, Switch, inputCls, useConfirm, useToast } from '../ui'

type Tab = 'produtos' | 'categorias' | 'adicionais'

export function MenuPage() {
  const [tab, setTab] = useState<Tab>('produtos')
  const cat = useCatalog()

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-lg border border-black/10 bg-white p-1" role="tablist">
          {(
            [
              ['produtos', 'Produtos'],
              ['categorias', 'Categorias'],
              ['adicionais', 'Adicionais'],
            ] as const
          ).map(([t, label]) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`shrink-0 rounded-md px-3 py-2 text-sm font-bold sm:px-3.5 ${tab === t ? 'bg-brand-ink text-white' : 'text-black/60 hover:text-black'}`}>
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs text-black/50">As mudanças aparecem no cardápio do site na hora.</p>
      </div>
      {cat.error ? (
        <ErrorState message={cat.error} onRetry={cat.reload} />
      ) : !cat.data ? (
        <Spinner />
      ) : tab === 'produtos' ? (
        <ProductsTab data={cat.data} reload={cat.reload} />
      ) : tab === 'categorias' ? (
        <CategoriesTab data={cat.data} reload={cat.reload} />
      ) : (
        <AddonsTab data={cat.data} reload={cat.reload} />
      )}
    </div>
  )
}

// ===========================================================================
// PRODUTOS
// ===========================================================================
type Filter = 'todos' | 'venda' | 'indisponiveis' | 'desativados'

function ProductsTab({ data, reload }: { data: Catalog; reload: () => Promise<void> }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [q, setQ] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [filter, setFilter] = useState<Filter>('todos')
  const [editing, setEditing] = useState<ProductRow | 'new' | 'new-combo' | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const list = data.products.filter((p) => {
    if (catFilter && p.category_id !== catFilter) return false
    if (filter === 'venda' && !(p.active && p.available)) return false
    if (filter === 'indisponiveis' && !(p.active && !p.available)) return false
    if (filter === 'desativados' && p.active) return false
    return !q || norm(`${p.name} ${p.description}`).includes(norm(q))
  })
  const grouped = data.categories.map((c) => ({ c, items: list.filter((p) => p.category_id === c.id) })).filter((g) => g.items.length)

  const patch = async (p: ProductRow, values: Partial<ProductRow>, msg: string) => {
    setBusy(p.id)
    const { error } = await requireSupabase().from('products').update(values).eq('id', p.id)
    setBusy(null)
    if (error) return toast('error', friendlyError(error))
    toast('success', msg)
    reload()
  }

  const remove = async (p: ProductRow) => {
    const r = await confirm({
      title: `Excluir "${p.name}"?`,
      message: 'O produto sai do cardápio e do painel. Pedidos antigos continuam com o nome e o valor registrados. Se quiser só tirar do ar por um tempo, use "Ativo" ou "Disponível".',
      confirmLabel: 'Excluir produto',
      danger: true,
    })
    if (!r.ok) return
    const { error } = await requireSupabase().from('products').delete().eq('id', p.id)
    if (error) return toast('error', friendlyError(error))
    toast('success', 'Produto excluído.')
    reload()
  }

  const counts = {
    todos: data.products.length,
    venda: data.products.filter((p) => p.active && p.available).length,
    indisponiveis: data.products.filter((p) => p.active && !p.available).length,
    desativados: data.products.filter((p) => !p.active).length,
  }

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-black/[.07] p-4">
          <label className="relative min-w-[200px] flex-1">
            <span className="sr-only">Buscar produto</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black/35" aria-hidden="true" />
            <input className={`${inputCls} pl-9`} placeholder="Buscar produto" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <select className={`${inputCls} w-auto`} value={catFilter} onChange={(e) => setCatFilter(e.target.value)} aria-label="Categoria">
            <option value="">Todas as categorias</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <Button variant="outline" icon={<Layers className="h-4 w-4" />} onClick={() => setEditing('new-combo')}>
              Novo combo
            </Button>
            <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              Novo produto
            </Button>
          </div>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-black/[.07] px-4 py-2.5">
          {(
            [
              ['todos', 'Todos'],
              ['venda', 'À venda'],
              ['indisponiveis', 'Indisponíveis'],
              ['desativados', 'Desativados'],
            ] as const
          ).map(([f, label]) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${filter === f ? 'bg-brand-ink text-white' : 'bg-black/[.04] text-black/60 hover:text-black'}`}>
              {label} <span className="opacity-60">{counts[f]}</span>
            </button>
          ))}
        </div>

        {grouped.length === 0 ? (
          <EmptyState icon={<Package className="h-6 w-6" />} title="Nenhum produto encontrado" text={q ? 'Tente outro termo de busca.' : 'Cadastre o primeiro produto.'} />
        ) : (
          grouped.map(({ c, items }) => (
            <section key={c.id}>
              <h3 className="sticky top-16 z-[5] flex items-center gap-2 border-b border-black/[.06] bg-[#FBFAF8] px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-black/50">
                {c.name}
                {!c.active && <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px] normal-case tracking-normal">categoria oculta</span>}
              </h3>
              <ul className="divide-y divide-black/[.05]">
                {items.map((p) => (
                  <li key={p.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap ${!p.active ? 'bg-black/[.02]' : ''}`}>
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-black/5">
                      {p.image_url ? <img src={asset(p.image_url)} alt="" className={`h-full w-full object-cover ${!p.active || !p.available ? 'opacity-40 grayscale' : ''}`} loading="lazy" /> : <ImageOff className="m-auto mt-4 h-5 w-5 text-black/25" aria-hidden="true" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        <span className={!p.active ? 'text-black/45' : ''}>{p.name}</span>
                        {p.is_combo && <span className="rounded bg-brand-gold/20 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[#6f5418]">combo</span>}
                        {p.featured && <span className="rounded bg-brand-red/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-brand-red">destaque</span>}
                        {!p.active && (
                          <span className="inline-flex items-center gap-1 rounded bg-black/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-black/60">
                            <EyeOff className="h-3 w-3" /> fora do cardápio
                          </span>
                        )}
                        {p.active && !p.available && <span className="rounded bg-brand-wine/10 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-brand-wine">indisponível</span>}
                      </p>
                      <p className="truncate text-xs text-black/50">{p.description || '—'}</p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums sm:hidden">
                        {p.price_from && <span className="text-[10px] font-semibold text-black/45">a partir de </span>}
                        {formatBRL(p.price)}
                      </p>
                    </div>
                    <span className="hidden shrink-0 text-right text-sm font-bold tabular-nums sm:block sm:w-28">
                      {p.price_from && <span className="text-[10px] font-semibold text-black/45">a partir de </span>}
                      {formatBRL(p.price)}
                    </span>
                    <div className="flex w-full items-center gap-4 sm:w-auto sm:justify-end">
                      <div className="shrink-0">
                        <Switch label="Disponível" checked={p.available} disabled={busy === p.id || !p.active} onChange={(v) => patch(p, { available: v }, v ? `${p.name} disponível de novo.` : `${p.name} marcado como indisponível.`)} />
                      </div>
                      <div className="shrink-0">
                        <Switch label="Ativo" checked={p.active} disabled={busy === p.id} onChange={(v) => patch(p, { active: v }, v ? `${p.name} voltou ao cardápio.` : `${p.name} saiu do cardápio.`)} />
                      </div>
                      <span className="flex-1 sm:hidden" />
                      <IconButton label={`Editar ${p.name}`} onClick={() => setEditing(p)}>
                        <Pencil className="h-4 w-4" />
                      </IconButton>
                      <IconButton label={`Excluir ${p.name}`} onClick={() => remove(p)} className="text-brand-wine">
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </Card>
      <p className="mt-3 text-xs text-black/50">
        <b>Disponível</b> desligado: o produto aparece no cardápio como "indisponível" e não pode ser pedido (ex.: acabou o ingrediente). <b>Ativo</b> desligado: o produto some do cardápio.
      </p>
      {editing && (
        <ProductForm
          catalog={data}
          product={typeof editing === 'string' ? null : editing}
          combo={editing === 'new-combo'}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            reload()
          }}
        />
      )}
    </>
  )
}

// ===========================================================================
// CATEGORIAS
// ===========================================================================
function CategoriesTab({ data, reload }: { data: Catalog; reload: () => Promise<void> }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const sb = requireSupabase()

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    const sort = Math.max(0, ...data.categories.map((c) => c.sort)) + 10
    const { error } = await sb.from('categories').insert({ name: name.trim(), sort })
    setSaving(false)
    if (error) return toast('error', friendlyError(error))
    setName('')
    toast('success', 'Categoria criada.')
    reload()
  }

  const update = async (c: CategoryRow, values: Partial<CategoryRow>, msg?: string) => {
    const { error } = await sb.from('categories').update(values).eq('id', c.id)
    if (error) return toast('error', friendlyError(error))
    if (msg) toast('success', msg)
    reload()
  }

  const move = async (i: number, dir: -1 | 1) => {
    const list = [...data.categories]
    const j = i + dir
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    const results = await Promise.all(list.map((c, k) => (c.sort !== k * 10 ? sb.from('categories').update({ sort: k * 10 }).eq('id', c.id) : null)))
    const err = results.find((r) => r?.error)?.error
    if (err) toast('error', friendlyError(err))
    reload()
  }

  const remove = async (c: CategoryRow) => {
    const n = data.products.filter((p) => p.category_id === c.id).length
    if (n) return toast('error', `"${c.name}" tem ${n} produto(s). Mova ou exclua os produtos antes.`)
    const r = await confirm({ title: `Excluir a categoria "${c.name}"?`, message: 'Esta ação não pode ser desfeita.', confirmLabel: 'Excluir', danger: true })
    if (!r.ok) return
    const { error } = await sb.from('categories').delete().eq('id', c.id)
    if (error) return toast('error', friendlyError(error))
    toast('success', 'Categoria excluída.')
    reload()
  }

  return (
    <Card className="max-w-3xl">
      <form onSubmit={add} className="flex gap-2 border-b border-black/[.07] p-4">
        <input className={inputCls} placeholder="Nome da nova categoria" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Nome da nova categoria" />
        <Button type="submit" variant="primary" loading={saving} icon={<Plus className="h-4 w-4" />}>
          Adicionar
        </Button>
      </form>
      <ul className="divide-y divide-black/[.06]">
        {data.categories.map((c, i) => (
          <CategoryItem key={c.id} c={c} count={data.products.filter((p) => p.category_id === c.id).length} first={i === 0} last={i === data.categories.length - 1} onMove={(d) => move(i, d)} onUpdate={update} onRemove={() => remove(c)} />
        ))}
      </ul>
    </Card>
  )
}

function CategoryItem({ c, count, first, last, onMove, onUpdate, onRemove }: { c: CategoryRow; count: number; first: boolean; last: boolean; onMove: (d: -1 | 1) => void; onUpdate: (c: CategoryRow, v: Partial<CategoryRow>, msg?: string) => void; onRemove: () => void }) {
  const [name, setName] = useState(c.name)
  const [tagline, setTagline] = useState(c.tagline ?? '')
  const dirty = name.trim() !== c.name || (tagline.trim() || null) !== (c.tagline || null)
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap">
      <div className="flex flex-col">
        <IconButton label="Subir" disabled={first} onClick={() => onMove(-1)} className="h-6 w-8">
          <ArrowUp className="h-3.5 w-3.5" />
        </IconButton>
        <IconButton label="Descer" disabled={last} onClick={() => onMove(1)} className="h-6 w-8">
          <ArrowDown className="h-3.5 w-3.5" />
        </IconButton>
      </div>
      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
        <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome da categoria" maxLength={60} />
        <input className={inputCls} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Frase curta (opcional)" aria-label="Frase da categoria" maxLength={80} />
      </div>
      <span className="w-20 text-xs text-black/50">{count} produto(s)</span>
      {dirty && (
        <Button size="sm" variant="dark" onClick={() => name.trim() && onUpdate(c, { name: name.trim(), tagline: tagline.trim() || null }, 'Categoria salva.')}>
          Salvar
        </Button>
      )}
      <div className="w-[96px]">
        <Switch label="Visível" checked={c.active} onChange={(v) => onUpdate(c, { active: v }, v ? 'Categoria visível no cardápio.' : 'Categoria oculta do cardápio.')} />
      </div>
      <IconButton label={`Excluir ${c.name}`} onClick={onRemove} className="text-brand-wine">
        <Trash2 className="h-4 w-4" />
      </IconButton>
    </li>
  )
}

// ===========================================================================
// ADICIONAIS (grupos de opções reutilizáveis)
// ===========================================================================
function AddonsTab({ data, reload }: { data: Catalog; reload: () => Promise<void> }) {
  const toast = useToast()
  const sb = requireSupabase()
  const [name, setName] = useState('')

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const { error } = await sb.from('option_groups').insert({ name: name.trim(), type: 'multiple', sort: data.groups.length * 10 })
    if (error) return toast('error', friendlyError(error))
    setName('')
    toast('success', 'Grupo criado. Agora cadastre as opções e vincule aos produtos.')
    reload()
  }

  return (
    <div className="max-w-4xl space-y-4">
      <Card className="p-4">
        <p className="text-sm text-black/65">
          Crie grupos como <b>Adicionais</b>, <b>Ponto da carne</b> ou <b>Escolha o refrigerante</b>, cadastre as opções com preço e depois marque em quais produtos o grupo aparece (aqui ou na edição do produto).
        </p>
        <form onSubmit={add} className="mt-3 flex gap-2">
          <input className={inputCls} placeholder="Nome do novo grupo (ex.: Adicionais)" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} aria-label="Nome do novo grupo" />
          <Button type="submit" variant="primary" icon={<Plus className="h-4 w-4" />}>
            Criar grupo
          </Button>
        </form>
      </Card>
      {data.groups.length === 0 && <EmptyState title="Nenhum grupo de adicionais" text="Os adicionais com preço ainda não foram cadastrados." />}
      {data.groups.map((g) => (
        <GroupEditor key={g.id} group={g} data={data} reload={reload} />
      ))}
    </div>
  )
}

function GroupEditor({ group, data, reload }: { group: OptionGroupRow; data: Catalog; reload: () => Promise<void> }) {
  const toast = useToast()
  const confirm = useConfirm()
  const sb = requireSupabase()
  const [g, setG] = useState(group)
  const [opts, setOpts] = useState<(OptionRow & { _new?: boolean })[]>(() => data.options.filter((o) => o.group_id === group.id))
  const [linked, setLinked] = useState<Set<string>>(() => new Set(data.links.filter((l) => l.group_id === group.id).map((l) => l.product_id)))
  const [saving, setSaving] = useState(false)
  const [showProducts, setShowProducts] = useState(false)
  const removedOpts = useRef(new Set<string>()).current

  const save = async () => {
    if (!g.name.trim()) return toast('error', 'Dê um nome ao grupo.')
    if (opts.some((o) => !o.name.trim())) return toast('error', 'Preencha o nome de todas as opções.')
    setSaving(true)
    try {
      const r1 = await sb.from('option_groups').update({ name: g.name.trim(), type: g.type, required: g.required, max_select: g.type === 'multiple' ? g.max_select : null }).eq('id', g.id)
      if (r1.error) throw r1.error
      if (removedOpts.size) {
        const r = await sb.from('options').delete().in('id', [...removedOpts])
        if (r.error) throw r.error
      }
      const rows = opts.map((o, i) => ({ ...(o._new ? {} : { id: o.id }), group_id: g.id, name: o.name.trim(), price: Number(o.price) || 0, available: o.available, sort: i * 10 }))
      const existing = rows.filter((r) => 'id' in r)
      const fresh = rows.filter((r) => !('id' in r))
      if (existing.length) {
        const r = await sb.from('options').upsert(existing)
        if (r.error) throw r.error
      }
      if (fresh.length) {
        const r = await sb.from('options').insert(fresh)
        if (r.error) throw r.error
      }
      // vínculos com produtos
      const before = new Set(data.links.filter((l) => l.group_id === g.id).map((l) => l.product_id))
      const add = [...linked].filter((id) => !before.has(id))
      const del = [...before].filter((id) => !linked.has(id))
      if (add.length) {
        const r = await sb.from('product_option_groups').insert(add.map((product_id) => ({ product_id, group_id: g.id, sort: g.sort })))
        if (r.error) throw r.error
      }
      if (del.length) {
        const r = await sb.from('product_option_groups').delete().eq('group_id', g.id).in('product_id', del)
        if (r.error) throw r.error
      }
      removedOpts.clear()
      toast('success', `Grupo "${g.name}" salvo.`)
      reload()
    } catch (e) {
      toast('error', friendlyError(e))
    } finally {
      setSaving(false)
    }
  }

  const removeGroup = async () => {
    const r = await confirm({ title: `Excluir o grupo "${group.name}"?`, message: 'As opções deste grupo deixam de aparecer em todos os produtos. Pedidos antigos não mudam.', confirmLabel: 'Excluir grupo', danger: true })
    if (!r.ok) return
    const { error } = await sb.from('option_groups').delete().eq('id', group.id)
    if (error) return toast('error', friendlyError(error))
    toast('success', 'Grupo excluído.')
    reload()
  }

  return (
    <Card className="p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <Field label="Nome do grupo">
          <input className={inputCls} value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} maxLength={60} />
        </Field>
        <Field label="Escolha">
          <select className={inputCls} value={g.type} onChange={(e) => setG({ ...g, type: e.target.value as 'single' | 'multiple' })}>
            <option value="multiple">Várias opções</option>
            <option value="single">Só uma opção</option>
          </select>
        </Field>
        {g.type === 'multiple' && (
          <Field label="Máximo">
            <input type="number" min={1} max={30} className={`${inputCls} w-24`} value={g.max_select ?? ''} placeholder="Sem limite" onChange={(e) => setG({ ...g, max_select: e.target.value ? Number(e.target.value) : null })} />
          </Field>
        )}
      </div>
      <div className="mt-3">
        <Switch label="Escolha obrigatória" description="O cliente precisa escolher antes de adicionar ao carrinho." checked={g.required} onChange={(v) => setG({ ...g, required: v })} />
      </div>

      <div className="mt-4 rounded-md border border-black/[.07]">
        <div className="grid grid-cols-[1fr_110px_100px_40px] gap-2 border-b border-black/[.07] px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-black/45">
          <span>Opção</span>
          <span>Preço (R$)</span>
          <span>Disponível</span>
          <span />
        </div>
        {opts.map((o, i) => (
          <div key={o.id} className="grid grid-cols-[1fr_110px_100px_40px] items-center gap-2 px-3 py-1.5">
            <input className={inputCls} value={o.name} onChange={(e) => setOpts(opts.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} placeholder="Ex.: Bacon" aria-label="Nome da opção" maxLength={60} />
            <input type="number" min={0} step="0.01" className={inputCls} value={o.price} onChange={(e) => setOpts(opts.map((x, k) => (k === i ? { ...x, price: Number(e.target.value) } : x)))} aria-label="Preço da opção" />
            <Switch label="Disponível" hideLabel checked={o.available} onChange={(v) => setOpts(opts.map((x, k) => (k === i ? { ...x, available: v } : x)))} />
            <IconButton
              label="Remover opção"
              className="text-brand-wine"
              onClick={() => {
                if (!o._new) removedOpts.add(o.id)
                setOpts(opts.filter((_, k) => k !== i))
              }}
            >
              <Trash2 className="h-4 w-4" />
            </IconButton>
          </div>
        ))}
        <button type="button" className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-bold text-brand-wine hover:bg-black/[.02]" onClick={() => setOpts([...opts, { id: `new-${Date.now()}`, group_id: g.id, name: '', price: 0, available: true, sort: 0, _new: true }])}>
          <Plus className="h-4 w-4" /> Adicionar opção
        </button>
      </div>

      <div className="mt-4">
        <button type="button" className="text-sm font-bold underline underline-offset-2" onClick={() => setShowProducts((v) => !v)} aria-expanded={showProducts}>
          Aparece em {linked.size} produto(s) · {showProducts ? 'ocultar' : 'escolher produtos'}
        </button>
        {showProducts && (
          <div className="mt-3 max-h-72 space-y-3 overflow-y-auto rounded-md border border-black/[.07] p-3">
            {data.categories.map((c) => {
              const items = data.products.filter((p) => p.category_id === c.id)
              if (!items.length) return null
              const all = items.every((p) => linked.has(p.id))
              return (
                <fieldset key={c.id}>
                  <legend className="mb-1 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-wider text-black/50">
                    {c.name}
                    <button
                      type="button"
                      className="font-bold normal-case tracking-normal text-brand-wine underline"
                      onClick={() => {
                        const s = new Set(linked)
                        items.forEach((p) => (all ? s.delete(p.id) : s.add(p.id)))
                        setLinked(s)
                      }}
                    >
                      {all ? 'desmarcar todos' : 'marcar todos'}
                    </button>
                  </legend>
                  <div className="grid gap-1 sm:grid-cols-2">
                    {items.map((p) => (
                      <label key={p.id} className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-brand-red"
                          checked={linked.has(p.id)}
                          onChange={(e) => {
                            const s = new Set(linked)
                            if (e.target.checked) s.add(p.id)
                            else s.delete(p.id)
                            setLinked(s)
                          }}
                        />
                        {p.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-between gap-2 border-t border-black/[.07] pt-4">
        <Button variant="danger" size="sm" icon={<Trash2 className="h-4 w-4" />} onClick={removeGroup}>
          Excluir grupo
        </Button>
        <Button variant="dark" loading={saving} onClick={save}>
          Salvar grupo
        </Button>
      </div>
    </Card>
  )
}
