import { CartDrawer } from './components/cart/CartDrawer'
import { IntroOverlay } from './components/intro/IntroOverlay'
import { FloatingActions } from './components/layout/FloatingActions'
import { Footer } from './components/layout/Footer'
import { Header } from './components/layout/Header'
import { MenuSection } from './components/menu/MenuSection'
import { ProductModal } from './components/menu/ProductModal'
import { Hero } from './components/sections/Hero'
import { Location } from './components/sections/Location'
import { Toast } from './components/ui/Toast'
import { CartProvider } from './context/CartContext'
import { UiProvider } from './context/UiContext'
import { useCatalogVersion } from './lib/backend/publicData'

export default function App() {
  // re-renderiza o site quando o cardápio/loja mudam no painel
  useCatalogVersion()
  return (
    <CartProvider>
      <UiProvider>
        <IntroOverlay />
        <a href="#cardapio" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:bg-white focus:px-4 focus:py-2 focus:text-brand-ink">
          Pular para o cardápio
        </a>
        <Header />
        <main>
          <Hero />
          <MenuSection />
          <Location />
        </main>
        <Footer />
        <FloatingActions />
        <ProductModal />
        <CartDrawer />
        <Toast />
      </UiProvider>
    </CartProvider>
  )
}
