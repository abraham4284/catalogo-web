import { useEffect, useRef } from "react";
import { WholesaleNotice } from '@/features/catalog'
import { getWhatsAppWholesaleInquiryHref } from '@/features/whatsapp/utils/whatsapp-general-inquiry'
import { Navigate, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { ProductCommerceActions } from "@/app/compositions/ProductCommerceActions";
import { QuickCatalogActions } from '@/app/compositions/QuickCatalogActions'
import {
  useCatalogListing,
  readCatalogFilters,
  createCatalogSearchParams,
  getCatalogHref,
  CatalogSearch,
  CategoryFilter,
  CatalogPaginationControls,
  ProductGrid,
  CatalogLoadingState,
  CatalogErrorState,
  CatalogEmptyState,
} from "@/features/catalog";

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readCatalogFilters(searchParams);
  const { categories, products: state, retry, searchError } = useCatalogListing(filters);
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const { key } = useLocation();
  const navigationType = useNavigationType();
  const previousFiltersRef = useRef<{ page: number; categorySlug?: string } | null>(null);

  useEffect(() => {
    const previous = previousFiltersRef.current;
    const next = { page: filters.page, categorySlug: filters.categorySlug };
    // POP belongs to native history restoration, including returns from a product.
    const resetDocument = navigationType === 'PUSH' && (!previous || previous.categorySlug !== filters.categorySlug);
    if (navigationType === 'POP' || (!resetDocument && previous?.page === filters.page)) {
      previousFiltersRef.current = next;
      return;
    }
    // One frame coordinates route focus/history; data completion never repeats it.
    const frame = requestAnimationFrame(() => {
      previousFiltersRef.current = next;
      if (resetDocument) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      else if (previous) resultsTopRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [key, navigationType, filters.page, filters.categorySlug]);

  if (
    state.status === "success" &&
    filters.page > state.data.pagination.totalPages
  ) {
    return (
      <Navigate
        replace
        to={getCatalogHref({
          ...filters,
          page: state.data.pagination.totalPages,
        })}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      <h1 className="text-3xl font-semibold">Productos</h1>
      <WholesaleNotice inquiryHref={getWhatsAppWholesaleInquiryHref()} />
      <div className="space-y-6">
      <CatalogSearch
        key={JSON.stringify([filters.search, filters.categorySlug])}
        search={filters.search}
        categorySlug={filters.categorySlug}
        categories={categories.status === 'success' ? categories.data : []}
        onRemoveCategory={() => setSearchParams(createCatalogSearchParams({ ...filters, categorySlug: undefined, page: 1 }))}
        onSearch={(search) =>
          setSearchParams(
            createCatalogSearchParams({ ...filters, search, page: 1 }),
          )
        }
      />
      {categories.status === "success" && (
        <CategoryFilter categories={categories.data} filters={filters} />
      )}
      {categories.status === "error" && state.status !== "error" && (
        <CatalogErrorState message="No pudimos cargar las categorías. Podés seguir buscando productos." />
      )}
      </div>
      <div ref={resultsTopRef} data-catalog-results className="space-y-6">
        {!searchError && state.status === "loading" && <CatalogLoadingState />}
        {state.status === "error" && (
          <CatalogErrorState message={state.message} onRetry={retry} />
        )}
        {state.status === "success" && (
          <>
            <section aria-labelledby="catalog-results" className="space-y-6">
              <h2
                id="catalog-results"
                className="break-words text-base font-medium"
              >
                {filters.search ? `Resultados para “${filters.search}” · ` : ""}
                {state.data.pagination.totalRecords} productos
              </h2>
              {state.data.items.length > 0 ? (
                <ProductGrid
                  products={state.data.items}
                  renderActions={(product) => (
                    <ProductCommerceActions product={product} />
                  )}
                />
              ) : (
                <div className="space-y-3">
                  <CatalogEmptyState filtered={Boolean(filters.search || filters.categorySlug)} />
                  {filters.search && filters.categorySlug && <button type="button" onClick={() => setSearchParams(createCatalogSearchParams({ ...filters, categorySlug: undefined, page: 1 }))} className="min-h-11 rounded-lg border px-4 py-2 underline focus-visible:outline-2 focus-visible:outline-ring">Buscar en todo VITRUNO</button>}
                </div>
              )}
            </section>
            <CatalogPaginationControls
              currentPage={state.data.pagination.currentPage}
              totalPages={state.data.pagination.totalPages}
              filters={filters}
            />
          </>
        )}
      </div>
      {state.status === 'success' && state.data.items.length > 0 && <QuickCatalogActions productsRef={resultsTopRef}
        categories={categories.status === 'success' ? categories.data : []}
        categoryStatus={categories.status} filters={filters} />}
    </div>
  );
}
