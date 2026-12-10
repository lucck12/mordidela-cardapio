// O site usa rotas por caminho (/admin, /pedido/...). Na prévia em arquivo único
// (aberta direto do computador, file://) não existe servidor para reescrever rotas,
// então usamos o hash: #/admin, #/pedido/...
export const hashMode = typeof window !== 'undefined' && (window.location.protocol === 'file:' || window.location.hash.startsWith('#/'))

export function appPath(): string {
  if (hashMode) {
    const h = window.location.hash.replace(/^#/, '')
    return h.startsWith('/') ? h.split('?')[0] : '/'
  }
  return window.location.pathname
}

/** Link interno que funciona nos dois modos. */
export const linkTo = (path: string) => (hashMode ? (path === '/' ? '#/' : `#${path}`) : path)

/** Resolve imagens do site (/images/...) embutidas na prévia; fora dela, devolve o caminho. */
export function asset(src: string): string
export function asset(src: string | null | undefined): string | null | undefined
export function asset(src: string | null | undefined) {
  if (!src) return src
  const map = (window as unknown as { __MORDIDELA_ASSETS__?: Record<string, string> }).__MORDIDELA_ASSETS__
  return map?.[src] ?? src
}
