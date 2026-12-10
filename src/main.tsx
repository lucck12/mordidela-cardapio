import { StrictMode, lazy, Suspense, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { loadPublicData, startPublicRealtime } from './lib/backend/publicData'
import { backendEnabled } from './lib/supabase'
import { appPath, hashMode } from './lib/appPath'

// Painel e acompanhamento carregam separados: não pesam no cardápio.
const AdminApp = lazy(() => import('./admin/AdminApp'))
const TrackingPage = lazy(() => import('./tracking/TrackingPage'))

const root = createRoot(document.getElementById('root')!)
const render = (node: ReactNode) => root.render(<StrictMode>{node}</StrictMode>)
const path = appPath()

// Na prévia (rotas por #), trocar de área recarrega a página certa.
if (hashMode) {
  window.addEventListener('hashchange', () => {
    const next = appPath()
    const area = (x: string) => (x.startsWith('/admin') ? 'admin' : x.startsWith('/pedido/') ? x : 'site')
    if (area(next) !== area(path)) window.location.reload()
  })
}

function Loading() {
  return (
    <div className="grid min-h-screen place-items-center bg-brand-ink text-white/60" role="status">
      Carregando…
    </div>
  )
}

if (path === '/admin' || path.startsWith('/admin/')) {
  render(
    <Suspense fallback={<Loading />}>
      <AdminApp />
    </Suspense>,
  )
} else if (path.startsWith('/pedido/')) {
  render(
    <Suspense fallback={<Loading />}>
      <TrackingPage token={decodeURIComponent(path.slice('/pedido/'.length).replace(/\/$/, ''))} />
    </Suspense>,
  )
} else if (backendEnabled) {
  // Cardápio, preços e status da loja vêm do banco antes de exibir o site.
  render(<Loading />)
  loadPublicData()
    .catch((error) => {
      // Sem conexão: mostra o cardápio do código, mas sem aceitar pedidos online
      // (o pedido cai no WhatsApp, como antes).
      console.error('Falha ao carregar o cardápio do servidor', error)
    })
    .finally(() => {
      render(<App />)
      startPublicRealtime()
    })
} else {
  render(<App />)
}
