import { missingRequired } from './pricing'
import type { Product } from '../types/menu'

/** Produto pode ir direto ao carrinho (sem abrir detalhes) quando não há escolha obrigatória. */
export const canQuickAdd = (p: Product) => p.available && missingRequired(p, {}).length === 0
