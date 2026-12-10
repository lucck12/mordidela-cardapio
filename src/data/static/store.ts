/**
 * DADOS DA LOJA — edite aqui para atualizar informações do site inteiro.
 *
 * Tudo que estiver marcado com `provisional: true` ou valor `null` ainda
 * NÃO foi confirmado pela Mordidela e aparece no site como "a confirmar".
 */

export interface DayHours {
  /** 0 = domingo ... 6 = sábado (igual a Date.getDay()). */
  day: number
  label: string
  /** null = fechado. Formato "HH:MM". Fechamento após meia-noite: use "24:30" etc. */
  open: string | null
  close: string | null
}

export interface PaymentMethod {
  id: string
  name: string
  /** true = permite informar troco. */
  acceptsChange?: boolean
  /** true = forma de pagamento ainda não confirmada pela loja. */
  provisional?: boolean
}

export const store = {
  name: 'Mordidela',
  complement: 'Burger & Grill',
  fullName: 'Mordidela Burger & Grill',
  segment: 'Hamburgueria',

  /**
   * Logotipo original. Coloque o arquivo em /public/images/ e informe o caminho.
   * Enquanto for null, o site mostra o nome em texto (identificação provisória).
   */
  logo: { src: '/images/logo-mordidela.png', alt: 'Mordidela Burger & Grill', width: 642, height: 120 } as null | { src: string; alt: string; width: number; height: number },

  /** Foto principal da primeira dobra. null = ilustração provisória. */
  heroImage: {
    src: '/images/hamburguer-mesa.webp',
    alt: 'Hambúrguer da Mordidela com bacon, frango crocante e carne na tábua de madeira',
    width: 624,
    height: 526,
  } as null | { src: string; alt: string; width: number; height: number },

  /** URL pública do site, usada em SEO/Open Graph. [CONFIRMAR DOMÍNIO] */
  siteUrl: 'https://www.mordidela.com.br',

  whatsapp: {
    /**
     * Somente dígitos, com DDI 55 + DDD. [CONFIRMAR NÚMERO OFICIAL PARA PEDIDOS]
     */
    number: '5522992295300',
    display: '(22) 99229-5300',
    confirmed: true, // confirmado pelo cliente em 02/12/2026
  },

  instagram: {
    handle: '@mordidelanovafriburgo',
    url: 'https://www.instagram.com/mordidelanovafriburgo/',
  },

  address: {
    street: 'Rua Monsenhor Miranda, 20, Loja 1',
    district: 'Centro',
    city: 'Nova Friburgo',
    state: 'RJ',
    country: 'BR',
    postalCode: '28610-230' as string | null,
  },

  /** Fuso usado para calcular "aberto agora". */
  timezone: 'America/Sao_Paulo',

  hours: [
    { day: 1, label: 'Segunda-feira', open: null, close: null },
    { day: 2, label: 'Terça-feira', open: '16:40', close: '23:00' },
    { day: 3, label: 'Quarta-feira', open: '16:40', close: '23:00' },
    { day: 4, label: 'Quinta-feira', open: '16:40', close: '23:00' },
    { day: 5, label: 'Sexta-feira', open: '16:40', close: '23:30' },
    { day: 6, label: 'Sábado', open: '16:40', close: '23:30' },
    { day: 0, label: 'Domingo', open: '16:40', close: '23:30' },
  ] as DayHours[],

  delivery: {
    available: true,
    pickupAvailable: true, // [CONFIRMAR] retirada no balcão
    regions: ['Nova Friburgo'],
    /**
     * Taxa de entrega em reais. null = não informada: o site mostra
     * "a confirmar pelo WhatsApp" e não soma ao total.
     */
    fee: null as number | null,
    /** Pedido mínimo em reais. null = não informado. */
    minimumOrder: null as number | null,
    /** Tempo estimado. null = não informado. */
    estimatedTime: null as string | null,
  },

  /**
   * FORMAS DE PAGAMENTO — PROVISÓRIAS. Nenhuma foi confirmada pela loja.
   * Substitua pela lista oficial e remova `provisional`.
   * Lista vazia = o cliente combina o pagamento pelo WhatsApp.
   */
  paymentMethods: [
    { id: 'pix', name: 'Pix' },
    { id: 'credito', name: 'Cartão de crédito' },
    { id: 'debito', name: 'Cartão de débito' },
    { id: 'dinheiro', name: 'Dinheiro', acceptsChange: true },
  ] as PaymentMethod[],
}

export const fullAddress = `${store.address.street}, ${store.address.district}, ${store.address.city} - ${store.address.state}`

export const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${store.fullName}, ${fullAddress}`,
)}`

export const mapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(fullAddress)}&output=embed`
