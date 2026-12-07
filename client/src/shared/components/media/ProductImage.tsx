import { useState } from 'react'

type ProductImageProps = { src: string | null; alt: string; loading?: 'lazy' | 'eager'; fallbackLabel?: string }

function ImageFallback({ label = 'Sin imagen' }: { label?: string }) {
  return <span className="px-3 text-center text-sm text-muted-foreground">{label}</span>
}

function LoadedProductImage({ src, alt, loading, fallbackLabel }: ProductImageProps & { src: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <ImageFallback label={fallbackLabel} />
  return <img src={src} alt={alt} loading={loading} onError={() => setFailed(true)} className="h-full w-full object-contain" />
}

export function ProductImage({ src, alt, loading, fallbackLabel }: ProductImageProps) {
  return src ? <LoadedProductImage key={src} src={src} alt={alt} loading={loading} fallbackLabel={fallbackLabel} /> : <ImageFallback label={fallbackLabel} />
}
