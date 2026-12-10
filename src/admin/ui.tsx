import { LoaderCircle, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// ---------------------------------------------------------------------------
// Botões
// ---------------------------------------------------------------------------
type Variant = 'primary' | 'dark' | 'ghost' | 'outline' | 'danger' | 'success'
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-red text-white hover:bg-[#e52423] shadow-[0_1px_0_rgba(0,0,0,.15)]',
  dark: 'bg-brand-ink text-white hover:bg-black',
  ghost: 'text-brand-ink hover:bg-black/5',
  outline: 'border border-black/15 bg-white text-brand-ink hover:border-black/35',
  danger: 'border border-brand-wine/30 bg-white text-brand-wine hover:bg-brand-wine hover:text-white',
  success: 'bg-[#1F8A3A] text-white hover:bg-[#176c2d]',
}

export function Button({
  variant = 'outline',
  size = 'md',
  loading,
  icon,
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; loading?: boolean; icon?: ReactNode }) {
  const sizes = { sm: 'min-h-[34px] px-3 text-xs', md: 'min-h-[42px] px-4 text-sm', lg: 'min-h-[50px] px-5 text-[15px]' }
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${sizes[size]} ${VARIANTS[variant]} ${className}`}
    >
      {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  )
}

export function IconButton({ label, children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} {...rest} className={`grid h-10 w-10 place-items-center rounded-md text-current transition hover:bg-black/5 disabled:opacity-40 ${className}`}>
      {children}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Campos
// ---------------------------------------------------------------------------
export const inputCls =
  'block w-full rounded-md border border-black/15 bg-white px-3 py-2.5 text-[15px] text-brand-ink placeholder:text-black/35 transition focus:border-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-ink/10 disabled:bg-black/[.03]'

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[12px] font-bold uppercase tracking-wider text-black/65">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-black/50">{hint}</p>}
      {error && <p className="mt-1 text-xs font-semibold text-brand-wine">{error}</p>}
    </div>
  )
}

export function Switch({ checked, onChange, label, disabled, description, hideLabel }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; description?: string; hideLabel?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-[#1F8A3A]' : 'bg-black/20'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      <span className={hideLabel ? 'sr-only' : ''}>
        <span className="block text-sm font-semibold">{label}</span>
        {description && <span className="block text-xs text-black/55">{description}</span>}
      </span>
    </label>
  )
}

// ---------------------------------------------------------------------------
// Estados
// ---------------------------------------------------------------------------
export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-black/50" role="status">
      <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden="true" /> {label}
    </div>
  )
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-black/5 text-black/40">{icon}</span>}
      <p className="text-base font-bold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-black/55">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-brand-wine/25 bg-brand-wine/5 p-4 text-sm text-brand-wine" role="alert">
      <span className="font-semibold">{message}</span>
      {onRetry && (
        <Button size="sm" variant="danger" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Painel lateral / modal (acessível: foco preso, Esc fecha)
// ---------------------------------------------------------------------------
function useModalBehavior(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const el = ref.current
    const focusable = () =>
      el ? Array.from(el.querySelectorAll<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter((x) => !x.hasAttribute('disabled')) : []
    window.setTimeout(() => (el?.querySelector<HTMLElement>('[data-autofocus]') ?? focusable()[0])?.focus(), 30)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeRef.current()
      }
      if (e.key === 'Tab' && el) {
        const f = focusable()
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      prev?.focus?.()
    }
  }, [open])
  return ref
}

export function Drawer({ open, onClose, title, subtitle, children, footer, width = 'max-w-xl' }: { open: boolean; onClose: () => void; title: ReactNode; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string }) {
  const ref = useModalBehavior(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[60]" role="presentation">
      <div className="adm-fade absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} className={`adm-slide absolute inset-y-0 right-0 flex w-full ${width} flex-col bg-[#FBFAF8] text-brand-ink shadow-2xl`}>
        <header className="flex items-start gap-3 border-b border-black/10 bg-white px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="text-lg font-extrabold leading-tight">{title}</div>
            {subtitle && <div className="mt-0.5 text-sm text-black/55">{subtitle}</div>}
          </div>
          <IconButton label="Fechar" onClick={onClose} className="-mr-2 -mt-1">
            <X className="h-5 w-5" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <footer className="border-t border-black/10 bg-white px-5 py-3" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useModalBehavior(open, onClose)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[70] grid place-items-center p-4" role="presentation">
      <div className="adm-fade absolute inset-0 bg-black/55" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="adm-pop relative w-full max-w-md rounded-lg bg-white text-brand-ink shadow-2xl">
        <div className="px-5 pb-2 pt-5">
          <h2 className="text-lg font-extrabold">{title}</h2>
        </div>
        <div className="px-5 pb-5 text-sm text-black/70">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-black/10 px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

/** Confirmação para ações destrutivas: `await confirm({...})` devolve true/false. */
interface ConfirmOpts {
  title: string
  message: ReactNode
  confirmLabel?: string
  danger?: boolean
  /** Pede um texto (ex.: motivo do cancelamento). */
  input?: { label: string; placeholder?: string; required?: boolean }
}
type ConfirmResult = { ok: boolean; text: string }
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<ConfirmResult>>(async () => ({ ok: false, text: '' }))
export const useConfirm = () => useContext(ConfirmCtx)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOpts & { resolve: (r: ConfirmResult) => void }) | null>(null)
  const [text, setText] = useState('')
  const ask = useCallback((o: ConfirmOpts) => new Promise<ConfirmResult>((resolve) => {
    setText('')
    setState({ ...o, resolve })
  }), [])
  const done = (ok: boolean) => {
    state?.resolve({ ok, text: text.trim() })
    setState(null)
  }
  const invalid = Boolean(state?.input?.required && !text.trim())
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <Modal
        open={!!state}
        onClose={() => done(false)}
        title={state?.title ?? ''}
        footer={
          <>
            <Button variant="ghost" onClick={() => done(false)}>
              Voltar
            </Button>
            <Button variant={state?.danger ? 'primary' : 'dark'} className={state?.danger ? '!bg-brand-wine hover:!bg-[#80000e]' : ''} disabled={invalid} onClick={() => done(true)}>
              {state?.confirmLabel ?? 'Confirmar'}
            </Button>
          </>
        }
      >
        <div>{state?.message}</div>
        {state?.input && (
          <div className="mt-4">
            <Field label={state.input.label} htmlFor="confirm-input">
              <input id="confirm-input" data-autofocus className={inputCls} placeholder={state.input.placeholder} value={text} onChange={(e) => setText(e.target.value)} maxLength={200} />
            </Field>
          </div>
        )}
      </Modal>
    </ConfirmCtx.Provider>
  )
}

// ---------------------------------------------------------------------------
// Avisos (toasts)
// ---------------------------------------------------------------------------
type ToastKind = 'success' | 'error' | 'info' | 'order'
interface Toast {
  id: number
  kind: ToastKind
  text: ReactNode
  action?: { label: string; onClick: () => void }
}
const ToastCtx = createContext<(kind: ToastKind, text: ReactNode, action?: Toast['action']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((kind: ToastKind, text: ReactNode, action?: Toast['action']) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-3), { id, kind, text, action }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'order' ? 12_000 : kind === 'error' ? 7000 : 3500)
  }, [])
  const colors: Record<ToastKind, string> = {
    success: 'border-l-[#1F8A3A]',
    error: 'border-l-brand-wine',
    info: 'border-l-brand-gold',
    order: 'border-l-brand-red',
  }
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] flex flex-col items-center gap-2 p-4 sm:bottom-auto sm:top-16 sm:items-end" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} role={t.kind === 'error' ? 'alert' : 'status'} className={`adm-pop pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-md border-l-4 bg-brand-ink px-4 py-3 text-sm text-white shadow-2xl ${colors[t.kind]}`}>
              <span className="flex-1">{t.text}</span>
              {t.action && (
                <button
                  type="button"
                  className="shrink-0 rounded bg-white/10 px-2.5 py-1 text-xs font-bold uppercase tracking-wide hover:bg-white/20"
                  onClick={() => {
                    t.action!.onClick()
                    setToasts((all) => all.filter((x) => x.id !== t.id))
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <button type="button" aria-label="Fechar aviso" className="shrink-0 text-white/50 hover:text-white" onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}>
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  )
}

/** Selo de etapa: cor + texto (nunca só cor). */
export function StatusPill({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-black/10 bg-white px-2.5 py-0.5 text-xs font-bold">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden="true" />
      {children}
    </span>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-black/[.08] bg-white ${className}`}>{children}</section>
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em] text-black/60">{children}</h2>
      {action}
    </div>
  )
}
