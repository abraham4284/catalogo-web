import { initializeCartIntroduction } from './compositions/cart-add-feedback'
import { observeBundleExistence, useBundleExistence } from '@/features/catalog/store/bundle-existence.store'
import { useCartCatalogRevalidation } from './compositions/useCartCatalogRevalidation'
import { loadCatalogBusiness } from '@/features/catalog'
import { useStorefrontPricing } from './compositions/useStorefrontPricing'
import { AnalyticsConsent, useAnalyticsConsent } from '@/features/analytics'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { StoreLayout } from '@/shared/components/layout/StoreLayout'
import { FeedbackToaster } from '@/shared/components/ui/FeedbackToaster'
import { calculateCartItemCount, hasSamePersistedCart, useCartStore } from '@/features/cart'
import { storefrontContent } from '@/content/storefront-content'
import { useStorefrontUi } from './storefront-ui.store'
import { StorePanels } from './compositions/StorePanels'
import { prefetchRoute } from './navigation-prefetch'
import { RouteSeo } from './compositions/RouteSeo'
import { FloatingWhatsAppContact } from './compositions/FloatingWhatsAppContact'
import { isProductDetailPath, useProductEntryScroll } from './compositions/useProductEntryScroll'

export function StoreRoute() {
  const { pathname, key } = useLocation()
  const combosVisible = useBundleExistence(state => state.exists)
  useEffect(observeBundleExistence, [])
  const items = useCartStore(state => state.items)
  useCartCatalogRevalidation(items, pathname === '/carrito')
  useProductEntryScroll(pathname, key)
  useEffect(() => {
    initializeCartIntroduction(useCartStore.getState().items.length === 0)
    const synchronizeCart = (event: StorageEvent) => {
      if ((event.key === 'catalogo-web-cart' || event.key === null)
        && !hasSamePersistedCart(event.newValue, useCartStore.getState().items)) void useCartStore.persist.rehydrate()
    }
    window.addEventListener('storage', synchronizeCart)
    return () => window.removeEventListener('storage', synchronizeCart)
  }, [])
  const previousPath = useRef(pathname)
  const cartCount = useCartStore((state) => calculateCartItemCount(state.items))
  const { effectiveSubtotal: cartTotal } = useStorefrontPricing()
  useEffect(() => { void loadCatalogBusiness() }, [pathname])
  const { panel, openCart, openMenu, closeForNavigation } = useStorefrontUi()

  useEffect(() => {
    if (previousPath.current !== pathname) {
      closeForNavigation()
      document.getElementById('main-content')?.focus({ preventScroll: isProductDetailPath(pathname) })
      previousPath.current = pathname
    }
  }, [pathname, closeForNavigation])

  return (
    <>
      <RouteSeo />
      <AnalyticsConsent />
      <StoreLayout
        combosVisible={combosVisible} cartCount={cartCount} cartTotal={cartTotal} cartOpen={panel === 'cart'} menuOpen={panel === 'menu'}
        onOpenCart={openCart} onOpenMenu={openMenu}
        onPrefetchRoute={prefetchRoute}
        onCookiePreferences={useAnalyticsConsent.getState().openPreferences}
        announcement={storefrontContent.announcement} footerNote={storefrontContent.footerNote}
      />
      <StorePanels />
      <FeedbackToaster />
      <FloatingWhatsAppContact />
    </>
  )
}
