/**
 * Tipos do cardápio. Esta estrutura espelha o que um futuro painel
 * administrativo / banco de dados deverá fornecer (ex.: uma API que
 * devolva `Category[]` e `Product[]`). Os componentes só dependem destes tipos.
 */

export type CategoryId = string

export interface Category {
  id: CategoryId
  name: string
  /** Texto curto exibido abaixo do título da categoria (opcional). */
  tagline?: string
}

export interface ProductImage {
  /** Caminho em /public (ex.: "/images/produtos/classico.webp"). Prefira WebP/AVIF. */
  src: string
  alt: string
  width?: number
  height?: number
}

export interface Option {
  id: string
  name: string
  /** Valor adicional em reais. 0 = sem custo. */
  price: number
}

export interface OptionGroup {
  id: string
  name: string
  /** single = escolha única (radio); multiple = várias (checkbox). */
  type: 'single' | 'multiple'
  required?: boolean
  /** Máximo de escolhas para grupos "multiple". */
  max?: number
  options: Option[]
}

export interface Product {
  id: string
  categoryId: CategoryId
  name: string
  /** Descrição curta para listagens. */
  description: string
  /** Lista de ingredientes exibida nos detalhes. */
  ingredients: string[]
  /** Preço base em reais. */
  price: number
  /** true = exibe "a partir de" (o preço final depende de opções no balcão/WhatsApp). */
  priceFrom?: boolean
  /** Preço anterior, para itens em promoção ("de R$ X por R$ Y"). */
  originalPrice?: number
  /** Quantas pessoas serve, quando informado. */
  serves?: number
  image?: ProductImage
  /** Aparece na seção "Destaques" e com selo no cardápio. */
  featured?: boolean
  /** false = aparece como indisponível e não pode ser adicionado. */
  available: boolean
  /** Grupos de adicionais / complementos / opções. */
  optionGroups?: OptionGroup[]
  /** Ingredientes que o cliente pode pedir para retirar. */
  removableIngredients?: string[]
  /** Apenas para combos/promoções: itens inclusos e condições. */
  comboItems?: string[]
  /** Produto cadastrado como combo no painel. */
  isCombo?: boolean
  promoConditions?: string
  /**
   * Marca dados provisórios. Enquanto houver algum produto provisório,
   * o site exibe o aviso de "cardápio provisório" e a mensagem do
   * WhatsApp é marcada como pedido de teste.
   */
  provisional?: boolean
}
