import { productById } from '../data/menu'
import type { Option, OptionGroup, Product } from '../types/menu'

/** Escolhas do cliente para um produto: groupId -> ids das opções. */
export type Selections = Record<string, string[]>

/** Linha do carrinho como é persistida (somente ids, preços são recalculados do cardápio). */
export interface CartLine {
  lineId: string
  productId: string
  selections: Selections
  removed: string[]
  notes: string
  qty: number
}

export interface ResolvedOption extends Option {
  groupId: string
  groupName: string
}

export interface ResolvedLine extends CartLine {
  product: Product
  options: ResolvedOption[]
  unitPrice: number
  total: number
}

const round = (n: number) => Math.round(n * 100) / 100

export function resolveOptions(product: Product, selections: Selections): ResolvedOption[] {
  const out: ResolvedOption[] = []
  for (const group of product.optionGroups ?? []) {
    const ids = selections[group.id] ?? []
    for (const opt of group.options) {
      if (ids.includes(opt.id)) out.push({ ...opt, groupId: group.id, groupName: group.name })
    }
  }
  return out
}

export function unitPrice(product: Product, selections: Selections) {
  return round(product.price + resolveOptions(product, selections).reduce((s, o) => s + o.price, 0))
}

/** Grupos obrigatórios sem escolha. */
export function missingRequired(product: Product, selections: Selections): OptionGroup[] {
  return (product.optionGroups ?? []).filter((g) => g.required && !(selections[g.id]?.length))
}

/** Mesmo produto + mesmas escolhas + mesma observação = mesma linha (soma quantidade). */
export function makeLineId(productId: string, selections: Selections, removed: string[], notes: string) {
  const sel = Object.keys(selections)
    .sort()
    .map((k) => `${k}:${[...selections[k]].sort().join(',')}`)
    .filter((s) => !s.endsWith(':'))
    .join('|')
  return [productId, sel, [...removed].sort().join(','), notes.trim().toLowerCase()].join('#')
}

/** Recalcula uma linha a partir do cardápio atual. Devolve null se o produto saiu do cardápio ou está indisponível. */
export function resolveLine(line: CartLine): ResolvedLine | null {
  const product = productById.get(line.productId)
  if (!product || !product.available) return null
  const validGroups = new Map((product.optionGroups ?? []).map((g) => [g.id, g]))
  const selections: Selections = {}
  for (const [gid, ids] of Object.entries(line.selections)) {
    const g = validGroups.get(gid)
    if (!g) continue
    selections[gid] = ids.filter((id) => g.options.some((o) => o.id === id))
  }
  const removed = line.removed.filter((r) => product.removableIngredients?.includes(r))
  const options = resolveOptions(product, selections)
  const up = unitPrice(product, selections)
  return { ...line, selections, removed, product, options, unitPrice: up, total: round(up * line.qty) }
}

export interface Totals {
  itemCount: number
  subtotal: number
  /** null = taxa não informada pela loja. */
  deliveryFee: number | null
  total: number
}

export function computeTotals(lines: ResolvedLine[], deliveryFee: number | null): Totals {
  const subtotal = round(lines.reduce((s, l) => s + l.total, 0))
  const itemCount = lines.reduce((s, l) => s + l.qty, 0)
  return { itemCount, subtotal, deliveryFee, total: round(subtotal + (deliveryFee ?? 0)) }
}
