import { KeyRound, LogOut, ShieldCheck, Smartphone } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { friendlyError, supabase } from '../lib/supabase'
import { load, save } from '../lib/storage'
import { Button, Field, inputCls, useConfirm, useToast } from './ui'

// ---------------------------------------------------------------------------
// Freio contra tentativas repetidas no login (neste aparelho).
// O Supabase também limita tentativas no servidor, por IP; isto só deixa o
// robô/curioso mais lento e avisa a pessoa.
// ---------------------------------------------------------------------------
const THROTTLE_KEY = 'mordidela:login-throttle:v1'
interface Throttle {
  fails: number
  until: number
}

export function useLoginThrottle() {
  const [t, setT] = useState<Throttle>(() => load<Throttle>(THROTTLE_KEY, { fails: 0, until: 0 }))
  const [now, setNow] = useState(() => Date.now())
  const waitMs = Math.max(0, t.until - now)

  useEffect(() => {
    if (!waitMs) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [waitMs])

  const update = (next: Throttle) => {
    setT(next)
    save(THROTTLE_KEY, next)
    setNow(Date.now())
  }
  return {
    waitSeconds: Math.ceil(waitMs / 1000),
    fail: () => {
      const fails = t.fails + 1
      // 5 erros: 1 min de espera; depois dobra a cada erro (máx. 15 min)
      const lockMs = fails >= 5 ? Math.min(15 * 60_000, 60_000 * 2 ** (fails - 5)) : 0
      update({ fails, until: lockMs ? Date.now() + lockMs : 0 })
    },
    success: () => update({ fails: 0, until: 0 }),
  }
}

export const waitLabel = (s: number) => (s >= 60 ? `${Math.ceil(s / 60)} min` : `${s} s`)

// ---------------------------------------------------------------------------
// Regras de senha forte
// ---------------------------------------------------------------------------
export function passwordProblem(pw: string, email?: string): string | null {
  if (pw.length < 12) return 'Use pelo menos 12 caracteres.'
  if (pw.length > 72) return 'Use no máximo 72 caracteres.'
  if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return 'Misture letras e números.'
  if (!/[^a-zA-Z0-9]/.test(pw) && !/[A-Z]/.test(pw)) return 'Inclua uma letra maiúscula ou um símbolo.'
  if (/^(.)\1+$/.test(pw) || /123456|abcdef|qwerty|senha|mordidela/i.test(pw)) return 'Senha fácil demais de adivinhar.'
  if (email && pw.toLowerCase().includes(email.split('@')[0].toLowerCase())) return 'Não use o seu e-mail na senha.'
  return null
}

// ---------------------------------------------------------------------------
// Tela do código de 6 dígitos (verificação em duas etapas)
// ---------------------------------------------------------------------------
export function MfaChallenge({ onVerified }: { onVerified: () => void }) {
  const sb = supabase!
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const throttle = useLoginThrottle()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || throttle.waitSeconds) return
    setError('')
    if (!/^\d{6}$/.test(code)) return setError('Digite os 6 números do aplicativo.')
    setBusy(true)
    const { data: factors, error: listErr } = await sb.auth.mfa.listFactors()
    const factor = factors?.totp.find((f) => f.status === 'verified')
    if (listErr || !factor) {
      setBusy(false)
      return setError(friendlyError(listErr, 'Não encontramos o aplicativo de código desta conta.'))
    }
    const { error: err } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code })
    setBusy(false)
    if (err) {
      throttle.fail()
      setCode('')
      return setError(/invalid|expired/i.test(err.message) ? 'Código incorreto ou vencido. Use o código que está aparecendo agora.' : friendlyError(err))
    }
    throttle.success()
    onVerified()
  }

  return (
    <form onSubmit={submit} noValidate>
      <Smartphone className="h-8 w-8 text-brand-red" aria-hidden="true" />
      <h1 className="mt-3 text-xl font-extrabold">Código de verificação</h1>
      <p className="mt-1 text-sm text-black/60">Abra o aplicativo autenticador no seu celular e digite o código de 6 números da Mordidela.</p>
      <div className="mt-5">
        <Field label="Código" htmlFor="mfa-code">
          <input
            id="mfa-code"
            className={`${inputCls} text-center text-2xl tracking-[0.5em]`}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            autoFocus
          />
        </Field>
      </div>
      {error && <p className="mt-3 text-sm font-semibold text-brand-wine" role="alert">{error}</p>}
      {throttle.waitSeconds > 0 && (
        <p className="mt-3 text-sm font-semibold text-brand-wine" role="status">Muitas tentativas. Aguarde {waitLabel(throttle.waitSeconds)}.</p>
      )}
      <Button type="submit" variant="primary" size="lg" className="mt-5 w-full" loading={busy} disabled={throttle.waitSeconds > 0}>
        Confirmar
      </Button>
      <button type="button" onClick={() => sb.auth.signOut({ scope: 'local' })} className="mt-4 w-full text-center text-xs font-semibold text-black/50 underline underline-offset-2 hover:text-black">
        Sair e entrar com outra conta
      </button>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Criar nova senha (link "Esqueci minha senha" ou troca pelo painel)
// ---------------------------------------------------------------------------
export function NewPasswordForm({ email, onDone, title = 'Criar nova senha' }: { email?: string; onDone: () => void; title?: string }) {
  const sb = supabase!
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    const problem = passwordProblem(pw, email)
    if (problem) return setError(problem)
    if (pw !== pw2) return setError('As duas senhas não são iguais.')
    setBusy(true)
    const { error: err } = await sb.auth.updateUser({ password: pw })
    setBusy(false)
    if (err) {
      if (/aal2|AAL2|assurance/i.test(err.message)) return setError('Confirme o código do aplicativo antes de trocar a senha (saia e entre de novo).')
      if (/reauthenticat/i.test(err.message)) return setError('Por segurança, saia e entre de novo antes de trocar a senha.')
      if (/weak|pwned|leaked|characters/i.test(err.message)) return setError('Senha fraca ou já vazada na internet. Escolha outra.')
      if (/same/i.test(err.message)) return setError('A nova senha precisa ser diferente da atual.')
      return setError(friendlyError(err, 'Não foi possível trocar a senha.'))
    }
    setPw('')
    setPw2('')
    onDone()
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="text-sm text-black/60">Mínimo de 12 caracteres, com letras e números. Não reaproveite senha de outro site.</p>
      <Field label="Nova senha" htmlFor="np-1">
        <input id="np-1" type="password" autoComplete="new-password" maxLength={72} className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} />
      </Field>
      <Field label="Repita a nova senha" htmlFor="np-2">
        <input id="np-2" type="password" autoComplete="new-password" maxLength={72} className={inputCls} value={pw2} onChange={(e) => setPw2(e.target.value)} />
      </Field>
      {error && <p className="text-sm font-semibold text-brand-wine" role="alert">{error}</p>}
      <Button type="submit" variant="primary" className="w-full" loading={busy} icon={<KeyRound className="h-4 w-4" />}>
        Salvar nova senha
      </Button>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Cartão "Segurança da conta" (Configurações)
// ---------------------------------------------------------------------------
interface Enrolling {
  id: string
  qr: string
  secret: string
}

export function AccountSecurity() {
  const sb = supabase!
  const toast = useToast()
  const confirm = useConfirm()
  const [factorId, setFactorId] = useState<string | null | undefined>(undefined)
  const [enrolling, setEnrolling] = useState<Enrolling | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [changingPw, setChangingPw] = useState(false)

  const refresh = () =>
    sb.auth.mfa.listFactors().then(({ data }) => setFactorId(data?.totp.find((f) => f.status === 'verified')?.id ?? null))
  useEffect(() => {
    sb.auth.mfa.listFactors().then(({ data }) => setFactorId(data?.totp.find((f) => f.status === 'verified')?.id ?? null))
    sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''))
  }, [sb])

  const start = async () => {
    setBusy(true)
    // apaga tentativas antigas que não foram concluídas
    const { data: list } = await sb.auth.mfa.listFactors()
    for (const f of list?.all ?? []) if (f.status === 'unverified') await sb.auth.mfa.unenroll({ factorId: f.id })
    const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Celular ${new Date().toLocaleDateString('pt-BR')}`, issuer: 'Mordidela Painel' })
    setBusy(false)
    if (error || !data) return toast('error', friendlyError(error, 'Não foi possível iniciar a verificação em duas etapas.'))
    setEnrolling({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
    setCode('')
  }

  const finish = async () => {
    if (!enrolling || !/^\d{6}$/.test(code)) return toast('error', 'Digite os 6 números que aparecem no aplicativo.')
    setBusy(true)
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: enrolling.id, code })
    setBusy(false)
    if (error) return toast('error', /invalid|expired/i.test(error.message) ? 'Código incorreto. Confira o horário do celular e tente o código atual.' : friendlyError(error))
    setEnrolling(null)
    toast('success', 'Verificação em duas etapas ativada. A partir de agora o painel pede o código ao entrar.')
    refresh()
  }

  const disable = async () => {
    if (!factorId) return
    const ok = await confirm({
      title: 'Desativar a verificação em duas etapas?',
      message: 'Sem ela, quem descobrir a senha consegue entrar no painel. Só desative se for trocar de celular, e ative de novo em seguida.',
      confirmLabel: 'Desativar',
      danger: true,
    })
    if (!ok.ok) return
    setBusy(true)
    const { error } = await sb.auth.mfa.unenroll({ factorId })
    setBusy(false)
    if (error) return toast('error', friendlyError(error))
    await sb.auth.refreshSession()
    toast('success', 'Verificação em duas etapas desativada.')
    refresh()
  }

  const signOutEverywhere = async () => {
    const ok = await confirm({
      title: 'Sair de todos os aparelhos?',
      message: 'O painel será fechado em todos os computadores e celulares, inclusive neste. Use se perdeu um aparelho ou desconfia que alguém entrou na conta.',
      confirmLabel: 'Sair de todos',
      danger: true,
    })
    if (ok.ok) await sb.auth.signOut({ scope: 'global' })
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-black/10 p-4">
        <div className="flex flex-wrap items-start gap-3">
          <ShieldCheck className={`h-6 w-6 shrink-0 ${factorId ? 'text-[#1F8A3A]' : 'text-brand-wine'}`} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">Verificação em duas etapas {factorId ? '· ATIVADA' : '· desativada'}</p>
            <p className="mt-0.5 text-sm text-black/60">
              Além da senha, o painel pede um código que muda a cada 30 segundos no seu celular (Google Authenticator, Microsoft Authenticator ou similar). Mesmo que alguém descubra a senha, não entra.
            </p>
          </div>
          {factorId === null && !enrolling && (
            <Button variant="primary" size="sm" loading={busy} onClick={start}>Ativar</Button>
          )}
          {factorId && (
            <Button variant="ghost" size="sm" loading={busy} onClick={disable}>Desativar</Button>
          )}
        </div>
        {enrolling && (
          <div className="mt-4 grid gap-4 border-t border-black/10 pt-4 sm:grid-cols-[180px_1fr]">
            <img src={enrolling.qr} alt="QR code para o aplicativo autenticador" width={180} height={180} className="rounded bg-white p-2 ring-1 ring-black/10" />
            <div className="space-y-3 text-sm">
              <p><b>1.</b> No celular, abra o aplicativo autenticador e escaneie o QR code.</p>
              <p className="break-all text-xs text-black/55">Sem câmera? Digite a chave: <code className="font-mono">{enrolling.secret}</code></p>
              <p><b>2.</b> Digite o código de 6 números que apareceu:</p>
              <div className="flex gap-2">
                <input
                  aria-label="Código de 6 números"
                  className={`${inputCls} max-w-[160px] text-center text-lg tracking-[0.4em]`}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <Button variant="primary" loading={busy} onClick={finish}>Confirmar</Button>
                <Button variant="ghost" onClick={() => setEnrolling(null)}>Cancelar</Button>
              </div>
              <p className="text-xs text-black/50">Perdeu o celular? No Supabase, em Authentication &gt; Users, abra o usuário e remova o fator MFA para entrar só com a senha e ativar de novo.</p>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-black/10 p-4">
        {changingPw ? (
          <div className="max-w-sm">
            <NewPasswordForm
              email={email}
              title="Trocar senha"
              onDone={() => {
                setChangingPw(false)
                toast('success', 'Senha trocada.')
              }}
            />
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setChangingPw(false)}>Cancelar</Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<KeyRound className="h-4 w-4" />} onClick={() => setChangingPw(true)}>Trocar senha</Button>
            <Button size="sm" variant="ghost" icon={<LogOut className="h-4 w-4" />} onClick={signOutEverywhere}>Sair de todos os aparelhos</Button>
          </div>
        )}
      </div>
    </div>
  )
}
