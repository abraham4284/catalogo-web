import { BundleDetailSkeleton } from "@/features/catalog/components/BundleSkeletons";
import { BundleCommerceActions } from "@/app/compositions/BundleCommerceActions";
import { bundleIsCurrent } from "@/features/catalog/utils/bundle-validity";
import { Link, useParams } from "react-router-dom";
import { useBundle } from "@/features/catalog/hooks/useBundles";
import {
  bundleSlugSchema,
  type Bundle,
} from "@/features/catalog/schemas/bundle.schemas";
import {
  BundleImage,
  BundlePrices,
} from "@/features/catalog/components/BundleCard";
import { CatalogErrorState } from "@/features/catalog";
import { ProductImage } from "@/shared/components/media/ProductImage";
import { useCommercialTick } from "@/shared/commercial/useCommercial";

import { Seo } from "@/shared/components/seo/Seo";
import {
  buildCanonical,
  getSeoImageUrl,
  DEFAULT_OG_IMAGE,
  normalizeSeoText,
} from "@/shared/seo/seo";

const modeCopy = {
  CUSTOM_PRICES: "Una combinación con precios según la condición de tu compra.",
  FIXED_PRICE: "Un precio definido para la combinación completa.",
  AUTO_RETAIL:
    "El precio de esta combinación se actualiza según los productos incluidos.",
  AUTO_WHOLESALE:
    "Combinación exclusiva para compras con condición mayorista confirmada.",
};
function BundleContent({ bundle }: { bundle: Bundle }) {
  useCommercialTick();
  return (
    <>
      <Seo
        metadata={{
          title: `${bundle.name} | Combos VITRUNO`,
          description: normalizeSeoText(
            bundle.description ||
              `Consultá por ${bundle.name} y confirmá precio, condiciones y disponibilidad.`,
            180,
          ),
          canonical: buildCanonical(`/combos/${bundle.slug}`),
          robots: "index,follow",
          ogImage: getSeoImageUrl(bundle.imageUrl) ?? DEFAULT_OG_IMAGE,
          imageAlt: bundle.name,
        }}
      />
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 flex-wrap items-center gap-2 text-sm"
      >
        <Link className="min-h-11 py-3 underline" to="/">
          Inicio
        </Link>{" "}
        /{" "}
        <Link className="min-h-11 py-3 underline" to="/combos">
          Combos
        </Link>{" "}
        / <span className="min-w-0 break-words">{bundle.name}</span>
      </nav>
      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <BundleImage bundle={bundle} eager />
        <div className="min-w-0 space-y-5 break-words">
          <h1 className="text-3xl font-semibold">{bundle.name}</h1>
          {bundle.description && (
            <p className="whitespace-pre-line text-muted-foreground">
              {bundle.description}
            </p>
          )}
          <p>{modeCopy[bundle.mode]}</p>
          <BundlePrices bundle={bundle} detail />
          <p className="font-medium">
            {bundle.stockAvailable === 0
              ? "Agotado"
              : "Disponibilidad estimada"}
          </p>
          <p className="text-sm text-muted-foreground">
            Confirmá la disponibilidad y coordiná tu entrega por WhatsApp.
          </p>

          <BundleCommerceActions bundle={bundle} />
          {!bundleIsCurrent(bundle) && (
            <button
              type="button"
              className="min-h-11 underline"
              onClick={() =>
                window.dispatchEvent(new Event("commercial-revalidate"))
              }
            >
              Actualizar precios del combo
            </button>
          )}
          <p className="text-xs text-muted-foreground">
            Precio y disponibilidad sujetos a confirmación. Podés combinar
            productos y combos en una sola propuesta.
          </p>
        </div>
      </div>
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Qué incluye</h2>
        <ul className="divide-y">
          {bundle.components.map((component) => (
            <li key={component.idProduct}>
              <Link
                to={`/productos/${component.slug}`}
                className="flex min-w-0 items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                  <ProductImage src={component.imageUrl} alt="" />
                </div>
                <span className="min-w-0 break-words">
                  {component.quantity} × {component.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
function LoadBundle({ slug }: { slug: string }) {
  const state = useBundle(slug);
  if (state.status === "success")
    return (
      <>
        {state.refreshing && (
          <p role="status" className="text-xs text-muted-foreground">
            Actualizando precios…
          </p>
        )}
        {state.refreshError && (
          <p role="status" className="text-sm">
            No pudimos actualizar el combo.{" "}
            <button
              type="button"
              className="min-h-11 underline"
              onClick={state.retry}
            >
              Reintentar
            </button>
          </p>
        )}
        <BundleContent bundle={state.data} />
      </>
    );
  return (
    <>
      <Seo
        metadata={{
          title: "Combo | VITRUNO",
          description: "Consultá combos de VITRUNO.",
          canonical: buildCanonical(`/combos/${slug}`),
          robots: "noindex,follow",
        }}
      />
      {state.status === "loading" ? (
        <BundleDetailSkeleton />
      ) : state.reason === "not-found" ? (
        <>
          <h1 className="text-3xl font-semibold">Combo no disponible</h1>
          <p>Este combo no está publicado o su vigencia terminó.</p>
          <Link className="underline" to="/combos">
            Ver combos
          </Link>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-semibold">Detalle del combo</h1>
          <CatalogErrorState onRetry={state.retry} message={state.message} />
        </>
      )}
    </>
  );
}
export function BundleDetailPage() {
  const parsed = bundleSlugSchema.safeParse(useParams().slug);
  return (
    <div className="min-w-0 space-y-8">
      {parsed.success ? (
        <LoadBundle key={parsed.data} slug={parsed.data} />
      ) : (
        <>
          <h1>Combo no disponible</h1>
          <Seo
            metadata={{
              title: "Combo no disponible | VITRUNO",
              description: "Explorá los combos disponibles.",
              canonical: buildCanonical("/combos"),
              robots: "noindex,follow",
            }}
          />
        </>
      )}
    </div>
  );
}
