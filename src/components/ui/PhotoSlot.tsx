import { asset } from '../../lib/appPath'
import { ImageIcon } from 'lucide-react'
import { useState } from 'react'
import type { ProductImage } from '../../types/menu'

interface Props {
  image?: ProductImage | null
  /** Texto exibido no espaço reservado enquanto não houver foto real. */
  label: string
  className?: string
  tone?: 'dark' | 'light' | 'red'
  /** Carregamento prioritário (somente imagens da primeira dobra). */
  priority?: boolean
  sizes?: string
}

/**
 * Foto real quando disponível; caso contrário, um espaço reservado
 * claramente identificado ("FOTO REAL A ENVIAR").
 */
export function PhotoSlot({ image, label, className = '', tone = 'dark', priority, sizes }: Props) {
  // Se a foto falhar (link externo fora do ar), volta para o espaço reservado
  const [failed, setFailed] = useState(false)
  if (image && !failed) {
    return (
      <img
        src={asset(image.src)}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        sizes={sizes}
        onError={() => setFailed(true)}
        className={`h-full w-full bg-black/10 object-cover ${className}`}
      />
    )
  }
  const tones = {
    dark: 'bg-[#1a1617] text-white/45 border-white/15',
    light: 'bg-[#ebe6de] text-black/45 border-black/15',
    red: 'bg-brand-wine text-white/70 border-white/25',
  }
  return (
    <div
      role="img"
      aria-label={`Espaço reservado para foto: ${label}`}
      className={`stripe-red flex h-full w-full flex-col items-center justify-center gap-2 border border-dashed p-3 text-center ${tones[tone]} ${className}`}
    >
      <ImageIcon className="h-6 w-6 opacity-70" aria-hidden="true" strokeWidth={1.5} />
      <span className="text-[10px] font-bold uppercase leading-tight tracking-[0.18em]">{label}</span>
    </div>
  )
}
