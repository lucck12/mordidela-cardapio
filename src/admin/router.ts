import { useSyncExternalStore } from 'react'
import { appPath, hashMode } from '../lib/appPath'

export type AdminRoute = 'inicio' | 'pedidos' | 'cardapio' | 'relatorios' | 'configuracoes'

const ROUTES: AdminRoute[] = ['inicio', 'pedidos', 'cardapio', 'relatorios', 'configuracoes']

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  window.addEventListener('popstate', l)
  window.addEventListener('hashchange', l)
  return () => {
    listeners.delete(l)
    window.removeEventListener('popstate', l)
    window.removeEventListener('hashchange', l)
  }
}

export function currentRoute(): AdminRoute {
  const seg = appPath().replace(/^\/admin\/?/, '').split('/')[0]
  return (ROUTES as string[]).includes(seg) ? (seg as AdminRoute) : 'inicio'
}

export const routePath = (r: AdminRoute) => (r === 'inicio' ? '/admin' : `/admin/${r}`)

export function navigate(r: AdminRoute) {
  const path = routePath(r)
  if (appPath() !== path) {
    if (hashMode) window.location.hash = path
    else window.history.pushState(null, '', path)
    emit()
  }
  window.scrollTo({ top: 0 })
}

export function useRoute() {
  useSyncExternalStore(subscribe, appPath)
  return currentRoute()
}
