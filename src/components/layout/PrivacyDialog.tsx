import { X } from 'lucide-react'
import { store } from '../../data/store'
import { useDialog } from '../../hooks/useDialog'

/**
 * Política de privacidade descrevendo o que ESTE site faz com dados.
 * [REVISAR com a Mordidela / jurídico antes da publicação.]
 */
export function PrivacyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div className="backdrop-enter absolute inset-0 bg-black/70" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="privacy-title" className="sheet-enter relative max-h-[88svh] w-full max-w-2xl overflow-y-auto bg-white p-6 text-brand-ink sm:p-10">
        <button type="button" onClick={onClose} className="absolute right-3 top-3 grid h-11 w-11 place-items-center hover:text-brand-wine" aria-label="Fechar política de privacidade">
          <X className="h-5 w-5" />
        </button>
        <h2 id="privacy-title" className="h-display pr-10 text-4xl">
          Política de privacidade
        </h2>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-black/75">
          <p>
            Este site da {store.fullName} não possui cadastro, não processa pagamentos e não envia seus dados para servidores próprios.
          </p>
          <p>
            <strong>Carrinho e dados de entrega.</strong> Os itens do carrinho e, para facilitar o próximo pedido, seu nome, telefone e endereço
            ficam salvos apenas no armazenamento local do seu navegador (localStorage), neste aparelho. Você pode apagá-los limpando o carrinho
            ou os dados de navegação do site.
          </p>
          {store.onlineOrders ? (
            <p>
              <strong>Envio do pedido.</strong> Ao finalizar, o pedido (itens, nome, telefone, endereço e observações) é enviado ao sistema da
              Mordidela, usado só para preparar, entregar e acompanhar o pedido. Apenas a equipe da loja tem acesso a esses dados. O link de
              acompanhamento mostra o andamento do pedido, sem telefone nem endereço.
            </p>
          ) : (
            <p>
              <strong>Envio do pedido.</strong> Ao finalizar, o site abre o WhatsApp com a mensagem do pedido preenchida. Os dados só são
              compartilhados com a Mordidela quando você envia essa mensagem, e passam a seguir também a política de privacidade do WhatsApp.
            </p>
          )}
          <p>
            <strong>Serviços de terceiros.</strong> O mapa da seção de localização é carregado do Google Maps, e os links abrem Instagram,
            WhatsApp e Google, que têm suas próprias políticas.
          </p>
          <p>
            Dúvidas sobre seus dados: fale com a Mordidela pelo WhatsApp {store.whatsapp.display} ou pelo Instagram {store.instagram.handle}.
          </p>
          <p className="tag-provisional-light">Texto a ser revisado pela Mordidela antes da publicação</p>
        </div>
      </div>
    </div>
  )
}
