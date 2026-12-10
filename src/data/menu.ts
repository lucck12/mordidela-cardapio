/**
 * Cardápio usado pelo site.
 *
 * Com o Supabase configurado, as listas abaixo são preenchidas com o que está
 * no banco (gerenciado em /admin > Cardápio). Sem ele, valem os dados de
 * `static/menu.ts`. As listas são alteradas "no lugar" para que todos os
 * componentes enxerguem a versão atual.
 */
import type { Category, Product } from '../types/menu'
import { categories as staticCategories, products as staticProducts } from './static/menu'

export const categories: Category[] = [...staticCategories]
export const products: Product[] = [...staticProducts]
export const productById = new Map<string, Product>()
export const featuredProducts: Product[] = []
export const comboProducts: Product[] = []

/** true enquanto o cardápio inteiro for de exemplo (ativa a marcação de "pedido de teste"). */
export const hasProvisionalMenu = false

function reindex() {
  productById.clear()
  for (const p of products) productById.set(p.id, p)
  featuredProducts.splice(0, featuredProducts.length, ...products.filter((p) => p.featured))
  comboProducts.splice(0, comboProducts.length, ...products.filter((p) => p.isCombo || p.categoryId === 'combos'))
}
reindex()

export function applyCatalog(nextCategories: Category[], nextProducts: Product[]) {
  categories.splice(0, categories.length, ...nextCategories)
  products.splice(0, products.length, ...nextProducts)
  reindex()
}
