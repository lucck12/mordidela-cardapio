import { MessageCircleCheck } from 'lucide-react'

/**
 * Tela após abrir o WhatsApp. Não diz que o pedido foi confirmado:
 * a confirmação vem da Mordidela na conversa.
 */
export function OrderSent({ onKeep, onClear }: { onKeep: () => void; onClear: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
      <span className="grid h-20 w-20 place-items-center bg-[#1f8a3a] text-white">
        <MessageCircleCheck className="h-10 w-10" aria-hidden="true" />
      </span>
      <p className="mt-6 font-display text-3xl uppercase leading-tight">Agora é só enviar no WhatsApp</p>
      <p className="mt-3 max-w-xs text-sm leading-relaxed text-black/65">
        Abrimos a conversa com a mensagem do seu pedido pronta. Toque em <strong>enviar</strong> no WhatsApp e aguarde a confirmação da Mordidela.
      </p>
      <div className="mt-8 grid w-full max-w-xs gap-3">
        <button type="button" onClick={onClear} className="btn-primary">
          Já enviei, limpar carrinho
        </button>
        <button type="button" onClick={onKeep} className="btn-outline-dark">
          Voltar ao pedido
        </button>
      </div>
    </div>
  )
}
