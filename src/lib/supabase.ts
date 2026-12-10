import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Conexão com o Supabase. As duas variáveis vêm do arquivo `.env`
 * (veja `.env.example`). A chave "anon/publishable" é pública por natureza:
 * quem protege os dados são as regras RLS do banco, não o sigilo desta chave.
 *
 * Sem as variáveis, o site funciona no modo antigo (pedido só pelo WhatsApp)
 * e o painel /admin mostra como configurar.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) as string | undefined

export const backendEnabled = Boolean(url && key)

/**
 * A pessoa chegou pelo link "Esqueci minha senha"? (lido ANTES de o Supabase
 * limpar o endereço). O painel usa isso para exigir a criação da senha nova.
 */
let recoveryPending = typeof window !== 'undefined' && /(^|[#&?])type=recovery(&|$)/.test(window.location.hash + window.location.search)
export const isRecoveryPending = () => recoveryPending
export const clearRecoveryPending = () => {
  recoveryPending = false
}

export const supabase: SupabaseClient | null = backendEnabled
  ? createClient(url!, key!, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'mordidela-admin-auth' },
      realtime: { params: { eventsPerSecond: 5 } },
    })
  : null

supabase?.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') recoveryPending = true
  if (event === 'SIGNED_OUT') recoveryPending = false
})

export function requireSupabase(): SupabaseClient {
  if (!supabase) throw new Error('Supabase não configurado (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).')
  return supabase
}

/**
 * Mensagem amigável a partir de um erro do Supabase/PostgREST.
 * Nunca mostra ao usuário detalhes técnicos (nomes de tabela, colunas, SQL):
 * só as mensagens escritas por nós no banco (código P0001) ou textos fixos.
 */
export function friendlyError(error: unknown, fallback = 'Não foi possível concluir. Tente de novo.'): string {
  if (!error) return fallback
  const e = error as { message?: string; code?: string; hint?: string; status?: number; name?: string }
  if (e.message && /Failed to fetch|NetworkError|Load failed/i.test(e.message)) {
    return 'Sem conexão com o servidor. Verifique a internet e tente de novo.'
  }
  if (e.status === 429 || e.code === 'over_request_rate_limit' || /rate limit|too many/i.test(e.message ?? '')) {
    return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.'
  }
  if (e.code === '42501' || e.status === 401 || e.status === 403) return 'Você não tem permissão para esta ação. Entre de novo no painel.'
  if (e.code === 'P0001' && e.message && e.message.length <= 200) return e.message // mensagens em português escritas no banco
  if (e.code === '23503') return 'Este item está sendo usado em outro lugar e não pode ser removido.'
  if (e.code === '23505') return 'Já existe um registro com esses dados.'
  if (e.code === '23514') return 'Algum valor está fora do permitido. Confira os campos.'
  if (e.code === '22001' || e.code === '22003') return 'Algum campo ficou grande demais. Confira os valores.'
  if (e.code === '22P02') return 'Algum campo está em formato inválido.'
  if (e.name === 'ClientError' && e.message && e.message.length < 120) return e.message // mensagens nossas do próprio site
  return fallback
}

/** Erro com mensagem para o usuário, criado pelo próprio site (não pelo banco). */
export class ClientError extends Error {
  name = 'ClientError'
}
