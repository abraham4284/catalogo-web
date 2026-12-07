import { Skeleton } from '@/shared/components/ui/Skeleton'

export function BundleCardSkeleton() {
  return <div aria-hidden="true" data-skeleton="bundle-card" className="min-w-0 space-y-3 rounded-xl border border-border/60 bg-card p-2 shadow-sm sm:p-3">
    <Skeleton className="aspect-square w-full rounded-lg" />
    <Skeleton className="h-10 w-4/5" />
    <Skeleton className="h-4 w-2/3" />
    <div className="space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-7 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-6 w-24 max-w-full rounded-full" /></div>
    <Skeleton className="h-4 w-4/5" />
    <Skeleton className="h-11 w-full rounded-lg" />
    <Skeleton className="h-11 w-2/3" />
  </div>
}
export function BundleGridSkeleton() {
  return <div aria-busy="true" data-skeleton="bundles">
    <p role="status" className="sr-only">Cargando combos…</p>
    <div aria-hidden="true" className="grid min-w-0 grid-cols-2 items-start gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 8 }, (_, index) => <BundleCardSkeleton key={index} />)}
    </div>
  </div>
}
export function BundleDetailSkeleton() {
  return <div aria-busy="true" data-skeleton="bundle-detail" className="min-w-0 space-y-8">
    <h1 className="sr-only">Detalle del combo</h1><p role="status" className="sr-only">Cargando combo…</p>
    <div aria-hidden="true" className="min-w-0 space-y-8">
      <Skeleton className="h-11 w-3/4" />
      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-lg" />
        <div className="min-w-0 space-y-5"><Skeleton className="h-20 w-full" /><Skeleton className="h-12 w-4/5" /><Skeleton className="h-28 w-full" /><Skeleton className="h-7 w-24 max-w-full rounded-full" /><Skeleton className="h-11 w-full" /></div>
      </div>
      <Skeleton className="h-8 w-1/2" /><Skeleton className="h-24 w-full" />
    </div>
  </div>
}
