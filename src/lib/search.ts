import type { Product } from '../types/menu'

/** Remove acentos e caixa para busca tolerante ("hamburguer" encontra "Hambúrguer"). */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

export function searchProducts(list: Product[], query: string) {
  const q = normalize(query)
  if (!q) return list
  const terms = q.split(/\s+/)
  return list.filter((p) => {
    const hay = normalize([p.name, p.description, ...p.ingredients, ...(p.comboItems ?? [])].join(' '))
    return terms.every((t) => hay.includes(t))
  })
}
