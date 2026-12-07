import { useStorefrontUi } from '../storefront-ui.store'

const INTRODUCTION_KEY = 'vitruno-cart-introduction-v1'
let seenInMemory = false
let initialized = false

function consumeIntroduction() {
  let seen = seenInMemory
  try { seen ||= sessionStorage.getItem(INTRODUCTION_KEY) === 'seen' } catch { /* Memory fallback. */ }
  seenInMemory = true
  try { sessionStorage.setItem(INTRODUCTION_KEY, 'seen') } catch { /* Memory fallback. */ }
  return seen
}
export function initializeCartIntroduction(startedEmpty: boolean) {
  if (initialized) return
  initialized = true
  if (!startedEmpty) consumeIntroduction()
}

// A successful click consumes this tab's introduction, even on touch or with a restored cart.
// Never observe cart length: hydration, verification and other tabs must not open UI.
export function showCartIntroduction({ wasEmpty, trigger }: { wasEmpty: boolean; trigger: HTMLButtonElement }): boolean {
  const seen = consumeIntroduction()
  if (seen || !wasEmpty || !trigger.isConnected || useStorefrontUi.getState().panel !== null
    || !window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) return false
  useStorefrontUi.getState().openCart(trigger)
  return true
}
