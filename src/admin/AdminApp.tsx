import { linkTo } from '../lib/appPath'
import type { Session } from '@supabase/supabase-js'
import { BarChart3, ClipboardList, LayoutDashboard, LogOut, Menu as MenuIcon, Settings, UtensilsCrossed, Volume2, VolumeX, Wifi, WifiOff, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { backendEnabled, clearRecoveryPending, friendlyError, isRecoveryPending, supabase } from '../lib/supabase'
import { OrdersProvider, useOrders } from './orders/OrdersProvider'
import { OrderDetail } from './orders/OrderDetail'
import { DashboardPage } from './pages/Dashboard'
import { OrdersPage } from './pages/Orders'
import { MenuPage } from './pages/Menu'
import { ReportsPage } from './pages/Reports'
import { SettingsPage } from './pages/Settings'
import { navigate, routePath, useRoute, type AdminRoute } from './router'
import { unlockSound } from './sound'
import { Button, ConfirmProvider, Field, inputCls, Spinner, ToastProvider, useToast } from './ui'
import { StoreOpenToggle } from './StoreOpenToggle'
import { MfaChallenge, NewPasswordForm, useLoginThrottle, waitLabel } from './security'
import { OrderSelectionProvider, useOrderSelection } from './orders/selection'

export default function AdminApp() {
  useEffect(() => {
    // painel não deve aparecer no Google
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    document.title = 'Painel · Mordidela'
    document.body.style.background = '#F3F1EE'
    return () => meta.remove()
  }, [])

  if (!backendEnabled || !supabase) return <NotConfigured />
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AuthGate />
      </ConfirmProvider>
    </ToastProvider>
  )
}

type Gate = { state: 'loading' } | { state: 'out' } | { state: 'mfa' } | { state: 'recovery'; email: string } | { state: 'denied'; email: string } | { state: 'in'; session: Session; name: string } | { state: 'error'; message: string }

function AuthGate() {
  const sb = supabase!
  const [gate, setGate] = useState<Gate>({ state: 'loading' })

  useEffect(() => {
    let alive = true
    const check = async (session: Session | null) => {
      if (!session) return alive && setGate({ state: 'out' })
      // verificação em duas etapas: senha certa ainda não basta se a conta tem código ativado
      const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel()
      if (!alive) return
      if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') return setGate({ state: 'mfa' })
      // chegou pelo link "Esqueci minha senha": obriga a criar a senha nova antes de usar o painel
      if (isRecoveryPending()) return setGate({ state: 'recovery', email: session.user.email ?? '' })
      // confere no banco se o usuário é administrador (a regra vale também no servidor, via RLS)
      const { data, error } = await sb.from('admins').select('name, email').eq('user_id', session.user.id).maybeSingle()
      if (!alive) return
      if (error) return setGate({ state: 'error', message: friendlyError(error, 'Não foi possível verificar o acesso.') })
      if (!data) return setGate({ state: 'denied', email: session.user.email ?? '' })
      setGate({ state: 'in', session, name: data.name || data.email })
    }
    sb.auth.getSession().then(({ data }) => check(data.session))
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED', 'PASSWORD_RECOVERY', 'MFA_CHALLENGE_VERIFIED'].includes(event)) check(session)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [sb])

  if (gate.state === 'loading') return <FullScreen><Spinner label="Verificando acesso…" /></FullScreen>
  if (gate.state === 'error')
    return (
      <FullScreen>
        <p className="text-center text-sm text-brand-wine">{gate.message}</p>
        <Button className="mx-auto mt-4 flex" onClick={() => window.location.reload()}>Tentar de novo</Button>
      </FullScreen>
    )
  if (gate.state === 'out') return <Login />
  if (gate.state === 'mfa')
    return (
      <FullScreen>
        <MfaChallenge onVerified={() => setGate({ state: 'loading' })} />
      </FullScreen>
    )
  if (gate.state === 'recovery')
    return (
      <FullScreen>
        <NewPasswordForm
          email={gate.email}
          onDone={() => {
            clearRecoveryPending()
            history.replaceState(null, '', window.location.pathname)
            window.location.reload()
          }}
        />
      </FullScreen>
    )
  if (gate.state === 'denied')
    return (
      <FullScreen>
        <h1 className="text-xl font-extrabold">Acesso não autorizado</h1>
        <p className="mt-2 text-sm text-black/60">
          A conta <b>{gate.email}</b> não tem permissão para acessar o painel da Mordidela.
        </p>
        <Button variant="dark" className="mt-6 w-full" onClick={() => sb.auth.signOut()}>
          Sair e entrar com outra conta
        </Button>
      </FullScreen>
    )
  return (
    <OrdersProvider>
      <OrderSelectionProvider>
        <Shell userName={gate.name} />
      </OrderSelectionProvider>
    </OrdersProvider>
  )
}

function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-ink p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-7 text-brand-ink shadow-2xl">{children}</div>
    </div>
  )
}

function Brand({ dark = true }: { dark?: boolean }) {
  return (
    <span className="flex flex-col items-start gap-1.5">
      <img src="/images/logo-mordidela.png" alt="Mordidela Burger & Grill" className="h-7 w-auto" width={122} height={28} />
      <span className={`text-[10px] font-extrabold uppercase tracking-[0.3em] ${dark ? 'text-brand-red' : 'text-brand-wine'}`}>Painel da loja</span>
    </span>
  )
}

function Login() {
  const sb = supabase!
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const throttle = useLoginThrottle()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || throttle.waitSeconds) return
    setError('')
    if (!email.trim() || !password) return setError('Preencha e-mail e senha.')
    if (email.length > 254 || password.length > 72) return setError('E-mail ou senha incorretos.')
    setBusy(true)
    const { error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (err) {
      throttle.fail()
      setPassword('')
      // mensagem igual para e-mail inexistente e senha errada (não revela quem tem conta)
      setError(/rate|many|429/i.test(err.message) || err.status === 429 ? 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' : /not confirmed/i.test(err.message) ? 'E-mail ou senha incorretos.' : /invalid|credentials|password|email/i.test(err.message) ? 'E-mail ou senha incorretos.' : friendlyError(err, 'Não foi possível entrar.'))
    } else {
      throttle.success()
    }
  }

  const reset = async () => {
    if (busy || resetSent) return
    if (!email.trim()) return setError('Digite seu e-mail acima para receber o link de nova senha.')
    setBusy(true)
    const { error: err } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin` })
    setBusy(false)
    // mesma resposta exista ou não a conta (não revela quais e-mails são cadastrados)
    if (err && (err.status === 429 || /rate|many|seconds/i.test(err.message))) setError('Aguarde alguns minutos antes de pedir outro link.')
    else setResetSent(true)
  }

  return (
    <div className="grid min-h-screen bg-brand-ink lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <img src="/images/hamburguer-mesa.webp" alt="" className="absolute inset-0 h-full w-full object-contain p-16 opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-ink via-transparent to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="font-display text-6xl uppercase leading-[0.9]">
            A cozinha
            <br />
            <span className="text-brand-red">no controle.</span>
          </p>
          <p className="mt-4 max-w-sm text-sm text-white/60">Pedidos do cardápio online chegando em tempo real, do aceite à entrega.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-5">
        <form onSubmit={submit} className="w-full max-w-sm rounded-xl bg-white p-7 text-brand-ink shadow-2xl" noValidate>
          <div className="mb-7 rounded-md bg-brand-ink p-3">
            <Brand />
          </div>
          <h1 className="text-2xl font-extrabold">Entrar no painel</h1>
          <p className="mt-1 text-sm text-black/55">Acesso exclusivo da equipe da Mordidela.</p>
          <div className="mt-6 space-y-4">
            <Field label="E-mail" htmlFor="login-email">
              <input id="login-email" type="email" autoComplete="username" maxLength={254} className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            </Field>
            <Field label="Senha" htmlFor="login-pass">
              <input id="login-pass" type="password" autoComplete="current-password" maxLength={72} className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
          </div>
          {error && <p className="mt-4 text-sm font-semibold text-brand-wine" role="alert">{error}</p>}
          {throttle.waitSeconds > 0 && (
            <p className="mt-4 text-sm font-semibold text-brand-wine" role="status">Muitas tentativas erradas. Aguarde {waitLabel(throttle.waitSeconds)} para tentar de novo.</p>
          )}
          {resetSent && <p className="mt-4 text-sm font-semibold text-[#1F8A3A]" role="status">Se o e-mail estiver cadastrado, você vai receber um link para criar nova senha.</p>}
          <Button type="submit" variant="primary" size="lg" className="mt-6 w-full" loading={busy} disabled={throttle.waitSeconds > 0}>
            Entrar
          </Button>
          <button type="button" onClick={reset} className="mt-4 w-full text-center text-xs font-semibold text-black/50 underline underline-offset-2 hover:text-black">
            Esqueci minha senha
          </button>
          <a href={linkTo('/')} className="mt-6 block text-center text-xs text-black/40 hover:text-black/70">← Voltar ao site</a>
        </form>
      </div>
    </div>
  )
}

const NAV: { route: AdminRoute; label: string; icon: typeof LayoutDashboard }[] = [
  { route: 'inicio', label: 'Visão geral', icon: LayoutDashboard },
  { route: 'pedidos', label: 'Pedidos', icon: ClipboardList },
  { route: 'cardapio', label: 'Cardápio', icon: UtensilsCrossed },
  { route: 'relatorios', label: 'Relatórios', icon: BarChart3 },
  { route: 'configuracoes', label: 'Configurações', icon: Settings },
]

function Shell({ userName }: { userName: string }) {
  const route = useRoute()
  const { orders, live, soundOn, setSoundOn, onNewOrder } = useOrders()
  const { selected, select } = useOrderSelection()
  const toast = useToast()
  const [mobileNav, setMobileNav] = useState(false)
  const pendingNew = orders.filter((o) => o.status === 'novo').length

  // aviso visual de novo pedido (em qualquer tela)
  useEffect(
    () =>
      onNewOrder((o) =>
        toast('order', (
          <span>
            <b>Novo pedido #{o.number}</b> · {o.customer_name}
          </span>
        ), { label: 'Ver', onClick: () => select(o.id) }),
      ),
    [onNewOrder, toast, select],
  )

  const go = (r: AdminRoute) => {
    navigate(r)
    setMobileNav(false)
  }

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Menu do painel">
      {NAV.map(({ route: r, label, icon: Icon }) => {
        const active = r === route
        return (
          <a
            key={r}
            href={routePath(r)}
            onClick={(e) => {
              e.preventDefault()
              go(r)
            }}
            aria-current={active ? 'page' : undefined}
            className={`group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition ${active ? 'bg-white/[.08] text-white' : 'text-white/60 hover:bg-white/[.04] hover:text-white'}`}
          >
            {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-brand-red" aria-hidden="true" />}
            <Icon className={`h-[18px] w-[18px] ${active ? 'text-brand-red' : ''}`} aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {r === 'pedidos' && pendingNew > 0 && (
              <span className="adm-new grid h-5 min-w-[20px] place-items-center rounded-full bg-brand-red px-1.5 text-[11px] font-extrabold text-white" aria-label={`${pendingNew} novos`}>
                {pendingNew}
              </span>
            )}
          </a>
        )
      })}
    </nav>
  )

  const footer = (
    <div className="space-y-3 border-t border-white/10 pt-4">
      <button
        type="button"
        onClick={() => {
          unlockSound()
          setSoundOn(!soundOn)
        }}
        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold text-white/70 hover:bg-white/[.04] hover:text-white"
        aria-pressed={soundOn}
      >
        {soundOn ? <Volume2 className="h-[18px] w-[18px] text-brand-gold" /> : <VolumeX className="h-[18px] w-[18px]" />}
        Som de novo pedido: {soundOn ? 'ligado' : 'desligado'}
      </button>
      <div className="flex items-center gap-3 px-3">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-wine text-xs font-extrabold uppercase text-white">{userName.slice(0, 1)}</span>
        <span className="min-w-0 flex-1 truncate text-xs text-white/60">{userName}</span>
        <button type="button" onClick={() => supabase!.auth.signOut()} className="grid h-8 w-8 place-items-center rounded text-white/50 hover:bg-white/10 hover:text-white" aria-label="Sair da conta" title="Sair">
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F3F1EE] text-brand-ink" onClick={unlockSound}>
      {/* Lateral (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-brand-ink p-4 lg:flex">
        <div className="mb-8 px-1 pt-1">
          <Brand />
        </div>
        {nav}
        <div className="mt-auto">{footer}</div>
      </aside>

      {/* Topo */}
      <header className="sticky top-0 z-20 border-b border-black/[.07] bg-[#F3F1EE]/90 backdrop-blur lg:ml-60">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <button type="button" className="grid h-10 w-10 place-items-center rounded-md hover:bg-black/5 lg:hidden" aria-label="Abrir menu" onClick={() => setMobileNav(true)}>
            <MenuIcon className="h-5 w-5" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-lg font-extrabold sm:text-xl">{NAV.find((n) => n.route === route)?.label}</h1>
          <LiveIndicator live={live} />
          <StoreOpenToggle />
        </div>
      </header>

      {/* Menu (celular) */}
      {mobileNav && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="adm-fade absolute inset-0 bg-black/60" onClick={() => setMobileNav(false)} aria-hidden="true" />
          <aside className="adm-slide absolute inset-y-0 left-0 flex w-72 flex-col bg-brand-ink p-4" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="mb-8 flex items-center justify-between px-1">
              <Brand />
              <button type="button" className="grid h-10 w-10 place-items-center text-white/70" onClick={() => setMobileNav(false)} aria-label="Fechar menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            <div className="mt-auto">{footer}</div>
          </aside>
        </div>
      )}

      <main className="min-w-0 overflow-x-clip px-4 pb-24 pt-5 sm:px-6 lg:ml-60">
        {route === 'inicio' && <DashboardPage />}
        {route === 'pedidos' && <OrdersPage />}
        {route === 'cardapio' && <MenuPage />}
        {route === 'relatorios' && <ReportsPage />}
        {route === 'configuracoes' && <SettingsPage />}
      </main>

      {/* Atalho para pedidos novos no celular */}
      {pendingNew > 0 && route !== 'pedidos' && (
        <button type="button" onClick={() => go('pedidos')} className="adm-new fixed bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full bg-brand-red px-5 py-3 text-sm font-extrabold text-white shadow-xl lg:hidden">
          {pendingNew} {pendingNew === 1 ? 'novo pedido' : 'novos pedidos'}
        </button>
      )}

      <OrderDetail orderId={selected} onClose={() => select(null)} />
    </div>
  )
}

function LiveIndicator({ live }: { live: 'connecting' | 'live' | 'offline' }) {
  const map = {
    live: { icon: Wifi, text: 'Ao vivo', cls: 'text-[#1F8A3A]' },
    connecting: { icon: Wifi, text: 'Conectando…', cls: 'text-black/40' },
    offline: { icon: WifiOff, text: 'Reconectando…', cls: 'text-brand-wine' },
  }[live]
  const Icon = map.icon
  return (
    <span className={`hidden items-center gap-1.5 text-xs font-bold sm:inline-flex ${map.cls}`} title={live === 'offline' ? 'Sem conexão em tempo real. A tela continua se atualizando a cada minuto.' : undefined}>
      {live === 'live' ? <span className="h-2 w-2 animate-pulse rounded-full bg-[#1F8A3A]" aria-hidden="true" /> : <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
      {map.text}
    </span>
  )
}

function NotConfigured() {
  return (
    <FullScreen>
      <h1 className="text-xl font-extrabold">Painel ainda não conectado</h1>
      <p className="mt-2 text-sm text-black/60">
        Falta configurar o banco de dados (Supabase). Preencha <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo <code>.env</code> e publique o site de novo. O passo a passo está no LEIA-ME.
      </p>
      <a href={linkTo('/')} className="mt-6 block text-center text-sm font-bold underline">Voltar ao site</a>
    </FullScreen>
  )
}
