const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Formata um valor em reais: 12.5 -> "R$ 12,50". */
export const formatBRL = (value: number) => brl.format(value).replace(/ /g, ' ')

/**
 * Limpa texto digitado pelo cliente: tira caracteres de controle/invisíveis
 * (mantém quebra de linha só onde `multiline`), junta espaços repetidos e corta no tamanho máximo.
 */
export function cleanText(value: string, max: number, multiline = false) {
  const noCtrl = value.replace(multiline ? /[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g : /[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
  return (multiline ? noCtrl.replace(/[ \t]+/g, ' ') : noCtrl.replace(/\s+/g, ' ')).trim().slice(0, max)
}

/** Limites de cada campo (os mesmos conferidos no servidor). */
export const LIMITS = { name: 80, street: 120, number: 20, district: 80, complement: 80, reference: 120, notes: 200, itemNotes: 140, changeFor: 5000 } as const

/** Mantém só dígitos. */
export const onlyDigits = (s: string) => s.replace(/\D/g, '')

/** Máscara de telefone brasileiro: (22) 99999-9999. */
export function maskPhone(value: string) {
  const d = onlyDigits(value).slice(0, 11)
  if (d.length <= 2) return d ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/** Converte "R$ 1.234,56" / "100" / "100,5" em número. NaN se inválido. */
export function parseMoney(value: string) {
  const cleaned = value.replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  return cleaned ? Number(cleaned) : NaN
}
