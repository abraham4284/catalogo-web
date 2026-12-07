import { ProductPromotionBadge } from './ProductPromotionBadge'
import { storefrontContent } from '@/content/storefront-content'
import { Link } from 'react-router-dom'
import type { CatalogProductDetail } from '../types/catalog.types'
import { ProductPrices } from './ProductPrices'
import type { ReactNode } from 'react'
import { getCatalogHref } from '../utils/catalog-url'
import { ProductGallery } from './ProductGallery'
import { ProductRichContentRenderer } from './ProductRichContentRenderer'
import { ProductAvailabilityBadge } from './ProductAvailabilityBadge'
import { ProductBreadcrumbs } from './ProductBreadcrumbs'
import { LastUnitBadge } from './LastUnitBadge'
import { ProductShareButton } from './ProductShareButton'

export function ProductDetail({ product, actions }: { product: CatalogProductDetail; actions?: ReactNode }) {
  const description = product.description?.trim()
  return (
    <div className="min-w-0 space-y-12">
      <div className="grid min-w-0 gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="min-w-0 space-y-4">
          <ProductBreadcrumbs product={product} />
          <ProductGallery key={product.idProduct} name={product.name} imageUrl={product.imageUrl} gallery={product.gallery} badge={<ProductPromotionBadge product={product} />} />
        </div>
        <div className="min-w-0 self-start space-y-6 break-words py-2 lg:pl-4">
          <div className="flex items-center justify-between gap-4">
            <Link to={getCatalogHref({ page: 1, categorySlug: product.category.slug })} className="min-w-0 text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">{product.category.name}</Link>
            <ProductShareButton name={product.name} slug={product.slug} />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{product.name}</h1>
          <ProductPrices variant="detail" priceSale={product.priceSale} priceWholesale={product.priceWholesale} commercial={product} />
          <div className="flex flex-wrap items-center gap-2">
            <ProductAvailabilityBadge status={product.availabilityStatus} />
            <LastUnitBadge availabilityStatus={product.availabilityStatus} stockAvailable={product.stockAvailable} />
          </div>
          {product.availabilityStatus === 'on_order' && (
            <p className="max-w-prose border-l-2 border-border pl-4 text-sm leading-relaxed text-muted-foreground">{storefrontContent.orderProductNotice}</p>
          )}
          {description && <p className="max-w-prose whitespace-pre-line text-muted-foreground">{product.description}</p>}
          {product.availabilityNote?.trim() && <p className="rounded-lg border bg-muted/60 p-4 text-sm leading-relaxed whitespace-pre-line">{product.availabilityNote}</p>}
          {actions}
          <p className="text-xs leading-relaxed text-muted-foreground">{product.promotions?.retail || product.promotions?.wholesale ? 'El carrito aplica las ofertas que corresponden a tu compra y verifica precio y disponibilidad antes de habilitar WhatsApp.' : product.availabilityStatus === 'in_stock' ? 'El carrito vuelve a verificar precio y disponibilidad antes de habilitar WhatsApp.' : product.availabilityStatus === 'on_order' ? 'Consultanos para confirmar condiciones y plazo del encargo.' : 'Consultanos para conocer la disponibilidad actual.'}</p>
        </div>
      </div>
      {product.richContent && product.richContent.blocks.length > 0 && (
        <section aria-labelledby="product-information" className="space-y-6 border-t pt-8">
          <h2 id="product-information" className="text-2xl font-semibold">Información del producto</h2>
          <ProductRichContentRenderer content={product.richContent} />
        </section>
      )}
    </div>
  )
}
