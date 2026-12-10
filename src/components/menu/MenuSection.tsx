import { Search, SearchX, Star, UtensilsCrossed, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { categories, products } from '../../data/menu'
import { store } from '../../data/store'
import { searchProducts } from '../../lib/search'
import { SectionHeading } from '../ui/Section'
import { useCatalogVersion } from '../../lib/backend/publicData'
import { ProductRow } from './ProductRow'
import { ScrollRow } from '../ui/ScrollRow'

type Filter = 'todos' | 'destaques' | string

export function MenuSection() {
  const [filter, setFilter] = useState<Filter>('todos')
  const [query, setQuery] = useState('')
  const topRef = useRef<HTMLDivElement>(null)
  // o cardápio pode mudar em tempo real pelo painel
  const version = useCatalogVersion()

  const results = useMemo(() => {
    let list = products
    if (filter === 'destaques') list = list.filter((p) => p.featured)
    else if (filter !== 'todos') list = list.filter((p) => p.categoryId === filter)
    return searchProducts(list, query)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, query, version])

  const groups = useMemo(() => {
    const visibleCats = filter === 'todos' || filter === 'destaques' ? categories : categories.filter((c) => c.id === filter)
    return visibleCats
      .map((c) => ({ category: c, items: results.filter((p) => p.categoryId === c.id) }))
      // Na busca/destaques escondemos categorias sem resultado; navegando, mostramos o estado vazio.
      .filter((g) => g.items.length > 0 || (!query && filter !== 'destaques'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, filter, query, version])

  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of products) m.set(p.categoryId, (m.get(p.categoryId) ?? 0) + 1)
    return m
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version])

  // Com "Todos", as categorias funcionam como índice: tocar rola até a seção,
  // e a faixa de cima acompanha a seção que está na tela.
  const browsing = filter === 'todos' && !query
  const [spy, setSpy] = useState<string | null>(null)
  const jumping = useRef(0)

  useEffect(() => {
    if (!browsing) {
      setSpy(null)
      return
    }
    let raf = 0
    const check = () => {
      raf = 0
      if (Date.now() < jumping.current) return
      const bar = topRef.current?.getBoundingClientRect()
      // a seção vira a atual quando seu topo passa por baixo da faixa de categorias
      const line = (bar ? bar.bottom : 140) + 8
      let current: string | null = null
      for (const c of categories) {
        const el = document.getElementById(`cat-${c.id}`)
        if (el && el.getBoundingClientRect().top <= line) current = c.id
      }
      // passou do fim do cardápio: mantém a última
      setSpy(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [browsing, version])

  const choose = (f: Filter) => {
    const isCategory = f !== 'todos' && f !== 'destaques'
    if (isCategory && browsing) {
      // rola até a seção sem esconder as outras
      const el = document.getElementById(`cat-${f}`)
      if (el) {
        jumping.current = Date.now() + 900
        setSpy(f)
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        window.setTimeout(() => (jumping.current = 0), 950)
        return
      }
    }
    if (f === 'todos') {
      // "Todos": volta ao começo da lista, com a faixa marcando "Todos"
      setFilter('todos')
      jumping.current = Date.now() + 900
      setSpy(null)
      const list = document.getElementById('menu-results')
      const bar = topRef.current
      if (list && bar) {
        const y = list.getBoundingClientRect().top + window.scrollY - 68 - bar.offsetHeight - 40
        if (window.scrollY > y) window.scrollTo({ top: y, behavior: 'smooth' })
      }
      window.setTimeout(() => (jumping.current = 0), 950)
      return
    }
    setFilter(isCategory && !query ? 'todos' : f)
    if (isCategory && !query) {
      // vindo de "Destaques": volta para a lista completa e rola até a seção
      window.setTimeout(() => {
        jumping.current = Date.now() + 900
        setSpy(f)
        document.getElementById(`cat-${f}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 30)
      return
    }
    // mantém o topo da lista visível ao trocar de filtro
    const el = topRef.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const activeChip: Filter = browsing ? spy ?? 'todos' : filter

  const chips: { id: Filter; label: string; count?: number }[] = [
    { id: 'todos', label: 'Todos' },
    { id: 'destaques', label: 'Destaques' },
    ...categories.map((c) => ({ id: c.id, label: c.name, count: counts.get(c.id) ?? 0 })),
  ]

  const noResults = query && results.length === 0

  return (
    <section id="cardapio" aria-labelledby="cardapio-title" className="bg-brand-paper pb-20 pt-8 text-brand-ink sm:pb-28 sm:pt-14">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <SectionHeading
            tone="light"
            eyebrow="Cardápio digital"
            id="cardapio-title"
            title={
              <>
                Escolha,
                <br className="hidden sm:block" /> personalize e peça.
              </>
            }
            intro={`Toque em um produto para ver os ingredientes, escolher a quantidade e deixar sua observação. ${store.onlineOrders ? 'O pedido é feito aqui mesmo, e você acompanha o andamento pelo link.' : 'O pedido é finalizado pelo WhatsApp.'}`}
          />
          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="menu-search" className="sr-only">
              Buscar no cardápio
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-black/45" aria-hidden="true" />
            <input
              id="menu-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar produto ou ingrediente"
              autoComplete="off"
              className="field h-14 pl-12 pr-12"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center text-black/60 hover:text-black"
                aria-label="Limpar busca"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Navegação por categorias (fixa ao rolar) */}
      <div ref={topRef} className="sticky top-[68px] z-20 mt-6 sm:mt-8 border-y border-black/10 bg-brand-paper/95 backdrop-blur" style={{ scrollMarginTop: 68 }}>
        <div className="container-x">
          <ScrollRow label="Categorias do cardápio" activeKey={activeChip} wrapperClassName="-mx-4 sm:mx-0" className="gap-2 px-4 py-3 sm:px-0">
            {chips.map((c) => {
              const active = activeChip === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls="menu-results"
                  onClick={() => choose(c.id)}
                  className={`group/chip flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2.5 text-[13px] font-extrabold uppercase tracking-wider transition duration-200 ${
                    active
                      ? 'bg-brand-ink text-white'
                      : 'bg-white text-brand-ink ring-1 ring-black/10 hover:-translate-y-0.5 hover:bg-brand-red hover:text-white hover:shadow-[0_6px_14px_rgba(255,49,48,0.35)] hover:ring-brand-red'
                  }`}
                >
                  {c.id === 'destaques' && <Star className={`h-3.5 w-3.5 ${active ? 'fill-brand-gold text-brand-gold' : 'group-hover/chip:fill-brand-gold group-hover/chip:text-brand-gold'}`} aria-hidden="true" />}
                  {c.label}
                  {c.count !== undefined && (
                    <span className={`text-[11px] tabular-nums transition-colors ${active ? 'text-brand-red' : 'text-black/55 group-hover/chip:text-white/85'}`}>{c.count}</span>
                  )}
                </button>
              )
            })}
          </ScrollRow>
        </div>
      </div>

      <div id="menu-results" className="container-x mt-4" role="tabpanel" aria-live="polite">
        {query && !noResults && (
          <p className="pt-4 text-sm text-black/60">
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'} para “{query}”
          </p>
        )}

        {noResults ? (
          <div className="flex flex-col items-center py-20 text-center">
            <SearchX className="h-10 w-10 text-black/30" aria-hidden="true" />
            <p className="mt-4 text-lg font-extrabold uppercase">Nada encontrado para “{query}”</p>
            <p className="mt-2 max-w-sm text-sm text-black/60">Confira a grafia ou busque por outro produto ou ingrediente.</p>
            <button type="button" className="btn-outline-dark mt-6" onClick={() => setQuery('')}>
              Limpar busca
            </button>
          </div>
        ) : (
          groups.map(({ category, items }) => (
            <div key={category.id} id={`cat-${category.id}`} className="pt-10 first:pt-6" style={{ scrollMarginTop: 110 }}>
              <div className="flex items-baseline justify-between gap-4 border-b-2 border-brand-ink pb-3">
                <h3 className="font-display text-3xl uppercase tracking-wide sm:text-4xl">{category.name}</h3>
                <span className="text-xs font-bold uppercase tracking-wider text-black/50">
                  {items.length} {items.length === 1 ? 'item' : 'itens'}
                </span>
              </div>
              {items.length === 0 ? (
                <div className="flex items-center gap-4 py-8 text-black/60">
                  <UtensilsCrossed className="h-6 w-6 shrink-0 text-black/30" aria-hidden="true" />
                  <p className="text-sm">
                    Ainda não há produtos cadastrados em <strong className="text-brand-ink">{category.name}</strong>. Volte em breve ou fale com a
                    gente no WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="grid lg:grid-cols-2 lg:gap-x-12">
                  {items.map((p) => (
                    <ProductRow key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  )
}
