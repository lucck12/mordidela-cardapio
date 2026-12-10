import { useCallback, useEffect, useState } from 'react'
import type { CategoryRow, OptionGroupRow, OptionRow, ProductOptionGroupRow, ProductRow } from '../../lib/backend/types'
import { ClientError, friendlyError, requireSupabase } from '../../lib/supabase'

export interface Catalog {
  categories: CategoryRow[]
  products: ProductRow[]
  groups: OptionGroupRow[]
  options: OptionRow[]
  links: ProductOptionGroupRow[]
}

/** Cardápio completo (inclusive desativados) para o painel. */
export function useCatalog() {
  const [data, setData] = useState<Catalog | null>(null)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    const sb = requireSupabase()
    const [c, p, g, o, l] = await Promise.all([
      sb.from('categories').select('*').order('sort'),
      sb.from('products').select('*').order('sort'),
      sb.from('option_groups').select('*').order('sort'),
      sb.from('options').select('*').order('sort'),
      sb.from('product_option_groups').select('*').order('sort'),
    ])
    const err = c.error || p.error || g.error || o.error || l.error
    if (err) return setError(friendlyError(err, 'Não foi possível carregar o cardápio.'))
    setError('')
    setData({
      categories: c.data as CategoryRow[],
      products: (p.data as ProductRow[]).map((x) => ({ ...x, price: Number(x.price), original_price: x.original_price === null ? null : Number(x.original_price) })),
      groups: g.data as OptionGroupRow[],
      options: (o.data as OptionRow[]).map((x) => ({ ...x, price: Number(x.price) })),
      links: l.data as ProductOptionGroupRow[],
    })
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, error, reload, setData }
}

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024
const MAX_PIXELS = 40_000_000 // ~ 8000 x 5000: evita "bomba" de imagem que trava o navegador

/**
 * Descobre o formato REAL do arquivo pelos primeiros bytes (a extensão e o tipo
 * informados pelo navegador podem ser falsificados). Aceita só JPG, PNG, WebP e AVIF.
 */
export async function sniffImageType(file: Blob): Promise<'jpeg' | 'png' | 'webp' | 'avif' | null> {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to))
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg'
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a) return 'png'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp'
  if (ascii(4, 8) === 'ftyp' && /^avi[fs]$/.test(ascii(8, 12))) return 'avif'
  return null
}

/**
 * Reduz e converte a foto para WebP no navegador antes de enviar.
 * Redesenhar a imagem também descarta qualquer conteúdo escondido no arquivo
 * e os dados de localização (GPS) que o celular grava nas fotos.
 */
export async function compressImage(file: File, maxSide = 1200): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new ClientError('Não foi possível abrir esta imagem. Tente outra foto (JPG, PNG ou WebP).')
  }
  if (bitmap.width * bitmap.height > MAX_PIXELS || bitmap.width < 50 || bitmap.height < 50) {
    bitmap.close()
    throw new ClientError('Tamanho de imagem fora do permitido (entre 50 px e 8000 px de lado).')
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/webp', 0.85))
  if (!blob || blob.type !== 'image/webp') throw new ClientError('Não foi possível processar a imagem neste navegador. Tente pelo Chrome.')
  if (blob.size > 3 * 1024 * 1024) throw new ClientError('A foto ficou grande demais mesmo depois de reduzida. Tente outra.')
  return blob
}

export async function uploadProductImage(file: File): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw new ClientError('Imagem muito grande (máximo 15 MB).')
  if (file.size < 100) throw new ClientError('Arquivo vazio ou corrompido.')
  if (!(await sniffImageType(file))) throw new ClientError('Escolha uma foto JPG, PNG, WebP ou AVIF (outros arquivos não são aceitos).')
  const blob = await compressImage(file)
  const sb = requireSupabase()
  const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.webp`
  const { error } = await sb.storage.from('produtos').upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000', upsert: false })
  if (error) throw new ClientError(friendlyError(error, 'Não foi possível enviar a foto.'))
  return sb.storage.from('produtos').getPublicUrl(path).data.publicUrl
}

export const slugId = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'item'
