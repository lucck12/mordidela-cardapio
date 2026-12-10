import { store } from './store'

/**
 * CONTEÚDO EDITORIAL — textos institucionais, galeria, avaliações e FAQ.
 * Campos `null` ou listas vazias aparecem no site como espaços reservados.
 */

export interface Review {
  author: string
  /** 1 a 5. Omitir quando a fonte não tiver nota. */
  rating?: number
  text: string
  source: 'Google' | 'Instagram' | 'iFood' | 'Outro'
  date?: string
  photo?: string
}

export interface GalleryImage {
  src: string
  alt: string
}

export const about = {
  /**
   * História da marca. [AGUARDANDO TEXTO OFICIAL DA MORDIDELA]
   * Enquanto for null, o site mostra um espaço reservado identificado.
   */
  story: null as string | null,
  /** Diferenciais reais informados pela loja. */
  highlights: [] as string[],
  /** Fotos reais do salão/fachada/equipe. */
  photos: [] as GalleryImage[],
}

/** Fotos para a seção "Experiência gastronômica" (closes, texturas, combos). */
export const gallery: GalleryImage[] = [
  // Fotos de produtos do cardápio online oficial (CDN Brendi). Troque por fotos editoriais quando houver.
  { src: '/images/produtos/88e2e9c73d5c99cc4fb0fcf0c85d051e.webp', alt: 'Hambúrguer Mordicostela' },
  { src: '/images/produtos/cc4e22bd5cf1877d41316a90994e49e0.webp', alt: 'Hambúrguer Mordipicanha' },
  { src: '/images/produtos/0d7998d21941050772bfc989c49362a7.webp', alt: 'Porção de onion rings' },
  { src: '/images/produtos/0fd9ece536ac92f475dd03a485274896.webp', alt: 'Mordibox I com hambúrgueres, frango e fritas' },
  { src: '/images/produtos/4c94b176b6383631b5f009aa4784fe34.webp', alt: 'Porção de fritas crocantes' },
  { src: '/images/produtos/8aefa3aba563679ef397dee8a583d1fc.webp', alt: 'Mordibox da Galera' },
]

/**
 * Avaliações reais e autorizadas. Não preencher com textos inventados.
 * Lista vazia = a seção direciona para Google e Instagram.
 */
export const reviews: Review[] = []

export const faq: { q: string; a: string }[] = [
  {
    q: 'Como faço para realizar um pedido?',
    a: 'Escolha seus itens no cardápio, personalize e adicione ao carrinho. No carrinho, preencha seus dados e toque em "Enviar pedido pelo WhatsApp". A mensagem chega pronta para a Mordidela, que confirma o pedido por lá.',
  },
  {
    q: 'A hamburgueria possui delivery?',
    a: `Sim. A Mordidela faz entregas em ${store.delivery.regions.join(', ')}.`,
  },
  {
    q: 'Quais são as formas de pagamento?',
    a: 'As formas de pagamento estão sendo confirmadas. Na dúvida, pergunte pelo WhatsApp antes de finalizar.',
  },
  {
    q: 'Posso retirar meu pedido?',
    a: `Ao finalizar, escolha "Retirada" e busque seu pedido na ${store.address.street}, ${store.address.district}, após a confirmação pelo WhatsApp.`,
  },
  {
    q: 'Qual é o horário de funcionamento?',
    a: 'De terça a quinta, das 16h40 às 23h. Sexta, sábado e domingo, das 16h40 às 23h30. Fechado às segundas-feiras.',
  },
  {
    q: 'Quais regiões são atendidas?',
    a: `Atendemos ${store.delivery.regions.join(', ')}. Para confirmar se seu bairro está na área de entrega, fale com a gente pelo WhatsApp.`,
  },
  {
    q: 'Posso personalizar meu hambúrguer?',
    a: 'Sim. Ao abrir um produto, deixe sua observação para a cozinha (por exemplo, sem cebola). Ela vai junto na mensagem do pedido.',
  },
  {
    q: 'Como acompanho meu pedido?',
    a: 'O acompanhamento é feito pela própria conversa no WhatsApp: a Mordidela confirma o pedido e avisa sobre o andamento por lá.',
  },
  {
    q: 'Como funciona a taxa de entrega?',
    a: 'O valor da taxa de entrega é informado pela Mordidela no WhatsApp, junto com a confirmação do pedido. O pedido não tem valor mínimo.',
  },
]
