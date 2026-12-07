import type { CartItem, AddCartItemInput, ProductCartSnapshot } from '@/features/cart/types/cart.types'
import type { CatalogBusiness } from '@/features/catalog'
import type { Bundle } from '@/features/catalog/schemas/bundle.schemas'
import { isWholesalePolicyValid } from '@/shared/utils/wholesale-policy'
import { cartLineKey, cartSelectionKey, cartSourceFingerprint } from '@/features/cart/domain/cart-identity'
import type { VerifiedCartSources } from '@/features/cart/store/cart.store'
import { toCartSnapshot, toBundleCartSnapshot, type CommerceProduct } from './catalog-cart-snapshot'
export const getCartSnapshotKey = cartSourceFingerprint
export const getCartVerificationKey = (items: readonly CartItem[]) => JSON.stringify(items.map(item => [cartLineKey(item), item.slug]).sort())
export { cartSelectionKey }
export type CartSourcesApi = {
  product: (slug: string, signal: AbortSignal) => Promise<CommerceProduct>
  bundle: (slug: string, signal: AbortSignal) => Promise<Bundle>
  business: (signal: AbortSignal) => Promise<CatalogBusiness>
}
async function pool<T, R>(items: readonly T[], job: (item: T) => Promise<R>, signal: AbortSignal): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length)
  let next = 0
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, async () => {
    while (!signal.aborted && next < items.length) {
      const index = next++
      try { results[index] = { status: 'fulfilled', value: await job(items[index]) } }
      catch (reason: unknown) { results[index] = { status: 'rejected', reason } }
    }
  }))
  return results
}
export async function revalidateCartSources(items: readonly CartItem[], api: CartSourcesApi, signal: AbortSignal): Promise<VerifiedCartSources | undefined> {
  if (signal.aborted) return undefined
  if (items.length > 100) return { snapshots: [], products: {}, policy: null, failedKeys: ['LIMIT'] }
  const failed = new Set<string>(), bundles = items.filter(item => item.kind === 'BUNDLE')
  const policyRequest = api.business(signal).then(value => value.pricing).catch(() => { failed.add('BUSINESS'); return null })
  const bundleResults = await pool(bundles, async item => {
    const value = await api.bundle(item.slug, signal)
    if (value.idBundle !== item.idBundle || value.slug !== item.slug) throw new Error('Identidad de combo distinta.')
    return value
  }, signal)
  if (signal.aborted) return undefined
  const knownBundles = new Map<string, Bundle>()
  bundleResults.forEach((result, index) => { if (result.status === 'fulfilled') knownBundles.set(cartLineKey(bundles[index]), result.value); else failed.add(cartLineKey(bundles[index])) })
  const required = new Map<number, { idProduct: number; slug: string }>()
  for (const item of items) {
    const components = item.kind === 'BUNDLE' ? knownBundles.get(cartLineKey(item))?.components ?? [] : [item]
    for (const component of components) {
      const previous = required.get(component.idProduct)
      if (previous && previous.slug !== component.slug) failed.add(cartLineKey(item))
      required.set(component.idProduct, { idProduct: component.idProduct, slug: component.slug })
    }
  }
  if (required.size > 100) { await policyRequest; return { snapshots: [], products: {}, policy: null, failedKeys: ['LIMIT'] } }
  const targets = [...required.values()]
  const productResults = await pool(targets, async target => {
    const product = await api.product(target.slug, signal)
    if (product.idProduct !== target.idProduct || product.slug !== target.slug || !product.name.trim()) throw new Error('Identidad de producto distinta.')
    return toCartSnapshot(product)
  }, signal)
  const products: Record<number, ProductCartSnapshot> = {}
  productResults.forEach((result, index) => { if (result.status === 'fulfilled') products[targets[index].idProduct] = result.value })
  const snapshots: AddCartItemInput[] = []
  for (const item of items) {
    if (item.kind === 'BUNDLE') {
      const bundle = knownBundles.get(cartLineKey(item))
      if (bundle) snapshots.push(toBundleCartSnapshot(bundle))
      if (!bundle || bundle.components.some(component => !products[component.idProduct])) failed.add(cartLineKey(item))
    } else if (products[item.idProduct]) snapshots.push(products[item.idProduct])
    else failed.add(cartLineKey(item))
  }
  const policy = await policyRequest
  if (!isWholesalePolicyValid(policy)) failed.add('POLICY')
  return signal.aborted ? undefined : { snapshots, products, policy, failedKeys: [...failed] }
}
