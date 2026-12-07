import { BundleGridSkeleton } from "@/features/catalog/components/BundleSkeletons";
import { BundleCommerceActions } from "@/app/compositions/BundleCommerceActions";
import { Link, useSearchParams } from "react-router-dom";
import { useBundles } from "@/features/catalog/hooks/useBundles";
import { BundleGrid } from "@/features/catalog/components/BundleCard";
import { CatalogErrorState } from "@/features/catalog";

export function CombosPage() {
  const [params, setParams] = useSearchParams();
  const raw = Number(params.get("page") ?? 1);
  const page = Number.isSafeInteger(raw) && raw > 0 ? raw : 1;
  const search = (params.get("search") ?? "").trim().slice(0, 150);
  const state = useBundles(page, search);
  const href = (next: number) =>
    `/combos?${new URLSearchParams({ ...(search ? { search } : {}), page: String(next) })}`;
  return (
    <div className="min-w-0 space-y-8">
      <nav aria-label="Breadcrumb" className="text-sm">
        <Link to="/" className="inline-flex min-h-11 items-center underline">
          Inicio
        </Link>{" "}
        / Combos
      </nav>
      <h1 className="text-3xl font-semibold">Combos</h1>
      <p className="max-w-prose text-muted-foreground">
        Descubrí combinaciones y consultanos para confirmar precio, condición de
        compra y disponibilidad. No se reservan productos desde la web.
      </p>
      <form
        key={search}
        onSubmit={(event) => {
          event.preventDefault();
          const value = String(
            new FormData(event.currentTarget).get("search") ?? "",
          ).trim();
          setParams(value ? { search: value } : {});
        }}
        className="flex min-w-0 flex-wrap gap-3"
      >
        <label className="min-w-0 flex-1 basis-44">
          Buscar combos por nombre
          <input
            name="search"
            defaultValue={search}
            maxLength={150}
            type="search"
            className="mt-2 min-h-11 w-full rounded-lg border px-3"
          />
        </label>
        <button className="min-h-11 self-end rounded-lg bg-primary px-5 py-3 text-primary-foreground">
          Buscar
        </button>
      </form>
      {state.status === "loading" && <BundleGridSkeleton />}
      {state.status === "error" && (
        <CatalogErrorState onRetry={state.retry} message={state.message} />
      )}
      {state.status === "success" && (
        <>
          {state.refreshing && (
            <p role="status" className="text-xs text-muted-foreground">
              Actualizando precios…
            </p>
          )}
          {state.refreshError && (
            <p role="status" className="text-sm">
              No pudimos actualizar los combos.{" "}
              <button
                type="button"
                className="min-h-11 underline"
                onClick={state.retry}
              >
                Reintentar
              </button>
            </p>
          )}
          {state.data.items.length ? (
            <BundleGrid
              items={state.data.items}
              renderActions={(bundle) => (
                <BundleCommerceActions bundle={bundle} />
              )}
            />
          ) : (
            <p>No encontramos combos para esta búsqueda.</p>
          )}
          {state.data.pagination.totalPages > 1 && (
            <nav
              aria-label="Paginación de combos"
              className="flex flex-wrap justify-center gap-5"
            >
              {page > 1 && (
                <Link className="min-h-11 py-3 underline" to={href(page - 1)}>
                  Anterior
                </Link>
              )}
              <span className="py-3">
                Página {state.data.pagination.page} de{" "}
                {state.data.pagination.totalPages}
              </span>
              {page < state.data.pagination.totalPages && (
                <Link className="min-h-11 py-3 underline" to={href(page + 1)}>
                  Siguiente
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
