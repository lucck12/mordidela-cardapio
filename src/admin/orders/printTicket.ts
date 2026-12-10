import type { OrderWithItems } from './OrdersProvider'
import { FULFILLMENT_LABEL, formatPhone } from '../status'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const brl = (v: number) => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** Imprime a comanda (formato bobina 80 mm, também funciona em A4). */
export function printTicket(o: OrderWithItems, storeName = 'Mordidela Burger & Grill') {
  const created = new Date(o.created_at)
  const items = o.order_items
    .map(
      (i) => `
      <div class="item">
        <div class="row"><b class="qty">${i.qty}x</b><b class="name">${esc(i.product_name)}</b></div>
        ${i.options.map((op) => `<div class="sub">+ ${esc(op.name)}</div>`).join('')}
        ${i.removed.map((r) => `<div class="sub strong">SEM ${esc(r.toUpperCase())}</div>`).join('')}
        ${i.notes ? `<div class="obs">OBS: ${esc(i.notes)}</div>` : ''}
      </div>`,
    )
    .join('')
  const addr = o.address
    ? `${esc(o.address.street)}, ${esc(o.address.number)}${o.address.complement ? ` - ${esc(o.address.complement)}` : ''}<br>${esc(o.address.district)}${o.address.reference ? `<br>Ref.: ${esc(o.address.reference)}` : ''}`
    : ''
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comanda #${o.number}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  * { box-sizing: border-box; }
  body { font: 13px/1.35 ui-monospace, "Courier New", monospace; color: #000; margin: 0; width: 72mm; }
  h1 { font-size: 15px; text-align: center; margin: 0 0 2px; text-transform: uppercase; }
  .num { font-size: 30px; font-weight: 800; text-align: center; margin: 4px 0; }
  .center { text-align: center; }
  .tag { display: inline-block; border: 2px solid #000; padding: 1px 8px; font-weight: 800; font-size: 15px; letter-spacing: 1px; }
  hr { border: 0; border-top: 1px dashed #000; margin: 8px 0; }
  .item { margin: 0 0 8px; }
  .row { display: flex; gap: 6px; font-size: 15px; }
  .qty { min-width: 28px; }
  .sub { padding-left: 34px; }
  .strong { font-weight: 800; }
  .obs { margin: 2px 0 0 34px; padding: 2px 4px; border: 1px solid #000; font-weight: 700; }
  .tot { display: flex; justify-content: space-between; }
  .big { font-size: 16px; font-weight: 800; }
  .notes { border: 2px solid #000; padding: 4px 6px; font-weight: 700; }
</style></head><body>
  <h1>${esc(storeName)}</h1>
  <div class="num">#${o.number}</div>
  <div class="center"><span class="tag">${FULFILLMENT_LABEL[o.fulfillment].toUpperCase()}</span></div>
  <div class="center" style="margin-top:4px">${created.toLocaleDateString('pt-BR')} ${created.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
  <hr>
  <div><b>Cliente:</b> ${esc(o.customer_name)}</div>
  ${o.customer_phone ? `<div><b>Tel.:</b> ${formatPhone(o.customer_phone)}</div>` : ''}
  ${addr ? `<div><b>Endereço:</b><br>${addr}</div>` : ''}
  <hr>
  ${items}
  ${o.notes ? `<hr><div class="notes">OBS. GERAL: ${esc(o.notes)}</div>` : ''}
  <hr>
  <div class="tot"><span>Subtotal</span><span>${brl(o.subtotal)}</span></div>
  ${o.fulfillment === 'entrega' ? `<div class="tot"><span>Taxa entrega</span><span>${o.delivery_fee_pending ? 'a definir' : brl(o.delivery_fee ?? 0)}</span></div>` : ''}
  <div class="tot big"><span>TOTAL</span><span>${brl(o.total)}</span></div>
  <div style="margin-top:4px"><b>Pagamento:</b> ${esc(o.payment_method_name ?? 'A combinar')}${o.change_for ? ` · troco p/ ${brl(o.change_for)}` : ''}</div>
  <hr><div class="center">Pedido pelo cardápio online</div>
</body></html>`

  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(frame)
  const doc = frame.contentWindow!.document
  doc.open()
  doc.write(html)
  doc.close()
  window.setTimeout(() => {
    frame.contentWindow!.focus()
    frame.contentWindow!.print()
    window.setTimeout(() => frame.remove(), 1000)
  }, 150)
}
