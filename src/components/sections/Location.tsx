import { Bike, MapPin, Navigation } from 'lucide-react'
import { fullAddress, mapsEmbedUrl, mapsSearchUrl, store } from '../../data/store'
import { formatBRL } from '../../lib/format'
import { formatHour, storeToday } from '../../lib/hours'
import { defaultGreeting, whatsappLink } from '../../lib/whatsapp'
import { WhatsAppIcon } from '../ui/BrandIcons'
import { OpenBadge } from '../layout/Header'
import { Reveal, SectionHeading } from '../ui/Section'

export function Location() {
  const today = storeToday()
  const { delivery } = store
  return (
    <section id="entrega" aria-labelledby="entrega-title" className="bg-brand-ink py-20 sm:py-28">
      <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <SectionHeading eyebrow="Entrega e localização" id="entrega-title" title={<>Onde a gente <span className="text-brand-red">está</span></>} />

          <Reveal className="mt-10 space-y-8">
            <div className="flex gap-4">
              <MapPin className="mt-1 h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />
              <address className="not-italic">
                <p className="font-extrabold uppercase tracking-wide">Endereço</p>
                <p className="mt-1 text-white/75">
                  {store.address.street}
                  <br />
                  {store.address.district}, {store.address.city} - {store.address.state}
                </p>
              </address>
            </div>

            <div className="flex gap-4">
              <Bike className="mt-1 h-5 w-5 shrink-0 text-brand-red" aria-hidden="true" />
              <div>
                <p className="font-extrabold uppercase tracking-wide">Delivery {delivery.available ? 'disponível' : 'indisponível'}</p>
                <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-white/75">
                  <dt className="text-white/55">Regiões</dt>
                  <dd>{delivery.regions.join(', ')}</dd>
                  <dt className="text-white/55">Taxa</dt>
                  <dd>{delivery.fee === null ? 'informada no WhatsApp' : formatBRL(delivery.fee)}</dd>
                  {delivery.minimumOrder !== null && (
                    <>
                      <dt className="text-white/55">Pedido mínimo</dt>
                      <dd>{formatBRL(delivery.minimumOrder)}</dd>
                    </>
                  )}
                  {delivery.estimatedTime && (
                    <>
                      <dt className="text-white/55">Tempo médio</dt>
                      <dd>{delivery.estimatedTime}</dd>
                    </>
                  )}
                  {delivery.pickupAvailable && (
                    <>
                      <dt className="text-white/55">Retirada</dt>
                      <dd>no balcão</dd>
                    </>
                  )}
                </dl>
              </div>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-extrabold uppercase tracking-wide">Horário de funcionamento</p>
                <OpenBadge className="text-white/70" />
              </div>
              <table className="mt-3 w-full text-sm">
                <caption className="sr-only">Horário de funcionamento por dia da semana</caption>
                <tbody>
                  {store.hours.map((h) => {
                    const isToday = h.day === today
                    return (
                      <tr key={h.day} className={`border-b border-white/10 ${isToday ? 'text-white' : 'text-white/70'}`}>
                        <th scope="row" className={`py-2.5 text-left font-semibold ${isToday ? 'text-brand-red' : ''}`}>
                          {h.label}
                          {isToday && <span className="ml-2 text-[10px] font-extrabold uppercase tracking-wider">hoje</span>}
                        </th>
                        <td className="py-2.5 text-right tabular-nums">
                          {h.open && h.close ? `${formatHour(h.open)} às ${formatHour(h.close)}` : 'Fechado'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a href={whatsappLink(defaultGreeting)} target="_blank" rel="noopener noreferrer" className="btn-primary">
                <WhatsAppIcon /> Falar no WhatsApp
              </a>
              <a href={mapsSearchUrl} target="_blank" rel="noopener noreferrer" className="btn-outline">
                <Navigation className="h-4 w-4" aria-hidden="true" /> Como chegar
              </a>
            </div>
          </Reveal>
        </div>

        <Reveal className="relative min-h-[360px] overflow-hidden border border-white/10 bg-[#1a1617] lg:min-h-full">
          <a href={mapsSearchUrl} target="_blank" rel="noopener noreferrer" className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/60">
            <span>
              <MapPin className="mx-auto mb-2 h-6 w-6 text-brand-red" aria-hidden="true" />
              Carregando mapa… <span className="underline">Abrir no Google Maps</span>
            </span>
          </a>
          <iframe
            title={`Mapa: ${store.fullName}, ${fullAddress}`}
            src={mapsEmbedUrl}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="no-referrer-when-downgrade"
            className="absolute inset-0 h-full w-full grayscale-[0.4] contrast-[1.05]"
          />
        </Reveal>
      </div>
    </section>
  )
}
