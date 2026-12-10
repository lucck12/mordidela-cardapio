import { ArrowDown, Bike, ShoppingBag } from 'lucide-react'
import { store } from '../../data/store'
import { formatBRL } from '../../lib/format'
import { defaultGreeting, whatsappLink } from '../../lib/whatsapp'
import { BurgerArt } from '../intro/BurgerArt'
import { WhatsAppIcon } from '../ui/BrandIcons'

const dur = (m: number) => (m >= 60 && m % 60 === 0 ? `${m / 60}h` : m > 60 ? `${Math.floor(m / 60)}h${m % 60}` : `${m}min`)

/** Prazo de entrega: vem de Configurações no painel; sem valor lá, usa o prazo informado pela loja (20min a 2h). */
function deliveryTime() {
  const { min, max } = store.prepTime
  if (min && max && min !== max) return `${dur(min)} a ${dur(max)}`
  if (min || max) return `até ${dur((max ?? min)!)}`
  return '20min a 2h'
}

export function Hero() {
  return (
    <section id="inicio" aria-labelledby="hero-title" className="grain relative overflow-hidden bg-brand-ink pt-[104px] sm:pt-[110px] lg:pt-[118px]">
      {/* Grafismo: bloco vermelho diagonal */}
      <div
        aria-hidden="true"
        className="absolute -right-[6%] top-0 hidden h-full w-[46%] bg-brand-red lg:block sm:-right-[18%] sm:w-[62%] lg:-right-[6%] lg:w-[46%]"
        style={{ clipPath: 'polygon(22% 0, 100% 0, 100% 100%, 0 100%)' }}
      />
      <div aria-hidden="true" className="absolute -right-[6%] top-0 hidden h-full w-[46%] lg:block bg-brand-wine/40 sm:-right-[18%] sm:w-[62%] lg:-right-[6%] lg:w-[46%]" style={{ clipPath: 'polygon(22% 0, 30% 0, 8% 100%, 0 100%)' }} />

      <div className="container-x relative flex min-h-[calc(100svh-104px)] flex-col gap-4 pb-6 sm:min-h-[calc(100svh-110px)] sm:gap-6 sm:pb-10 lg:grid lg:min-h-[calc(100svh-118px)] lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-4 lg:pb-20">
        <div className="relative z-10 order-2 lg:order-1">
          <p className="eyebrow flex items-center gap-3 text-white/70">
            <span className="h-px w-8 bg-brand-red" aria-hidden="true" />
            {store.segment} · Centro de {store.address.city}
          </p>
          <h1 id="hero-title" className="h-display mt-4 text-[min(15vw,8.5svh)] [@media(max-height:700px)]:mt-2 text-white sm:mt-8 sm:text-[104px] lg:text-[124px] xl:text-[140px]">
            Dá uma
            <span className="block text-brand-red">Mordidela.</span>
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-[1.55] text-white/75 sm:mt-5 sm:text-lg sm:leading-relaxed">
            Hambúrgueres e grelhados no Centro de {store.address.city}. Monte seu pedido pelo cardápio e{' '}
            {store.onlineOrders ? 'acompanhe cada etapa até chegar na sua casa.' : 'finalize direto no WhatsApp.'}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:gap-3">
            <a href="#cardapio" className="btn-primary min-h-[44px] whitespace-nowrap px-2 text-[11px] tracking-[0.04em] min-[360px]:text-xs xs:px-4 xs:tracking-[0.08em] sm:min-h-[48px] sm:px-8">
              Ver cardápio <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
            <a href={whatsappLink(defaultGreeting)} target="_blank" rel="noopener noreferrer" className="btn-outline min-h-[44px] whitespace-nowrap px-2 text-[11px] tracking-[0.04em] min-[360px]:text-xs xs:px-4 xs:tracking-[0.08em] sm:min-h-[48px] sm:px-8">
              <WhatsAppIcon className="h-[18px] w-[18px] shrink-0 xs:h-5 xs:w-5" /> Fazer pedido
            </a>
          </div>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] font-semibold text-white/80 xs:gap-x-4 xs:text-sm">
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Bike className="h-4 w-4 text-brand-red" aria-hidden="true" /> Entrega {deliveryTime()}
            </span>
            <span className="h-1 w-1 rotate-45 bg-brand-red" aria-hidden="true" />
            <span className="flex items-center gap-2 whitespace-nowrap">
              <ShoppingBag className="h-4 w-4 text-brand-red" aria-hidden="true" />
              {store.delivery.minimumOrder ? `Pedido mínimo ${formatBRL(store.delivery.minimumOrder)}` : 'Sem pedido mínimo'}
            </span>
          </p>
        </div>

        <div className="hero-burger relative order-1 flex min-h-[130px] w-full flex-1 flex-col lg:order-2 lg:block lg:min-h-0 lg:flex-none">
          <div
            aria-hidden="true"
            className="absolute -right-[50vw] -top-3 bottom-3 left-[16%] bg-brand-red lg:hidden"
            style={{ clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)' }}
          />
          {!store.heroImage && <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 select-none whitespace-nowrap font-display text-[22vw] uppercase leading-none text-transparent sm:text-[150px] lg:text-[170px]"
            style={{ WebkitTextStroke: '1.5px rgba(255,255,255,0.14)' }}
          >
            Grill
          </span>}
          {store.heroImage ? (
            <div className="relative flex-1 lg:pt-12">
              <img
                src={store.heroImage.src}
                alt={store.heroImage.alt}
                width={store.heroImage.width}
                height={store.heroImage.height}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-x-0 bottom-0 top-2 mx-auto h-[calc(100%-8px)] max-h-[480px] w-auto max-w-full object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)] lg:relative lg:inset-auto lg:h-auto lg:max-h-none lg:w-full lg:max-w-[620px]"
              />
            </div>
          ) : (
            <div className="hero-float relative pt-10 sm:pt-14">
              <BurgerArt mode="hero" className="mx-auto w-[86%] drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]" title="Ilustração de hambúrguer em camadas" />
            </div>
          )}
          {!store.heroImage && (
            <p className="tag-provisional absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap bg-brand-ink/70">Ilustração provisória · foto real a enviar</p>
          )}
        </div>
      </div>

      {/* Faixa de marca */}
      <div className="relative overflow-hidden border-y border-brand-ink bg-brand-red py-3 text-brand-ink" aria-hidden="true">
        <div className="marquee">
          {Array.from({ length: 2 }).map((_, k) => (
            <div key={k} className="flex shrink-0 items-center">
              {Array.from({ length: 6 }).map((__, i) => (
                <span key={i} className="flex items-center font-display text-2xl uppercase tracking-wide">
                  <span className="px-6">{store.name}</span>
                  <span className="h-2 w-2 rotate-45 bg-brand-ink" />
                  <span className="px-6">{store.complement}</span>
                  <span className="h-2 w-2 rotate-45 bg-brand-ink" />
                  <span className="px-6">{store.address.city}</span>
                  <span className="h-2 w-2 rotate-45 bg-brand-ink" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
