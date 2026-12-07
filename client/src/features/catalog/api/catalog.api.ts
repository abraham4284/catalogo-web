import { z } from 'zod'
import { requestInFlight } from '@/shared/api/inflight'
import { receiveCommercialData } from '@/shared/commercial/commercial-clock'
import { BUNDLE_CONTRACT_VERSION, bundleDetailSchema, bundlesQuerySchema, bundlesResponseSchema, bundleSlugSchema } from '../schemas/bundle.schemas'
import { getCatalogHttp } from '@/shared/api/catalog-http'
import {
  catalogBusinessSchema,
  catalogCategorySchema,
  catalogProductDetailSchema,
  catalogSlugSchema,
  catalogProductsQuerySchema,
  catalogProductsResponseSchema,
  catalogSuccessEnvelopeSchema,
} from '../schemas/catalog.schemas'
import type {
  CatalogBusiness,
  CatalogCategory,
  CatalogProductDetail,
  CatalogProductsQuery,
  CatalogProductsResponse,
} from '../types/catalog.types'
import { CatalogError, normalizeCatalogError, parseCatalogBackendError } from './catalog.error'

type BundleRequestParams = { contractVersion: typeof BUNDLE_CONTRACT_VERSION } & Partial<z.output<typeof bundlesQuerySchema>>
type CatalogRequestParams = CatalogProductsQuery | BundleRequestParams

async function performCatalogRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  params?: CatalogRequestParams,
  signal?: AbortSignal,
  optionalMessage = false,
): Promise<T> {
  try {
    const http = getConfiguredCatalogHttp()
    const response = await http.get<unknown>(path, { params, signal })
    const backendError = parseCatalogBackendError(response.data, response.status)
    if (backendError) throw backendError

    const envelope = optionalMessage ? z.object({ status: z.literal(true), message: z.string().optional(), data: schema }) : catalogSuccessEnvelopeSchema(schema)
    const result = envelope.safeParse(response.data)
    if (!result.success) {
      throw new CatalogError('INVALID_RESPONSE', 'La respuesta del catálogo no es válida.', {
        statusCode: response.status,
      })
    }

    return receiveCommercialData(result.data.data)
  } catch (error: unknown) {
    throw normalizeCatalogError(error)
  }
}

function requestCatalog<T>(path: string, schema: z.ZodType<T>, params?: CatalogRequestParams, signal?: AbortSignal, optionalMessage = false): Promise<T> {
  return requestInFlight(JSON.stringify([path, params, optionalMessage]), sharedSignal => performCatalogRequest(path, schema, params, sharedSignal, optionalMessage), signal).catch((error: unknown) => { throw normalizeCatalogError(error) })
}

function getConfiguredCatalogHttp() {
  try {
    return getCatalogHttp()
  } catch {
    throw new CatalogError('INVALID_INPUT', 'La URL de la API de catálogo no está configurada correctamente.')
  }
}

export function getCatalogBusiness(signal?: AbortSignal): Promise<CatalogBusiness> {
  return requestCatalog('/catalog', catalogBusinessSchema, undefined, signal)
}

export function getCatalogCategories(signal?: AbortSignal): Promise<CatalogCategory[]> {
  return requestCatalog('/catalog/categories', z.array(catalogCategorySchema), undefined, signal)
}

export async function getCatalogProducts(
  query: CatalogProductsQuery = {},
  signal?: AbortSignal,
): Promise<CatalogProductsResponse> {
  try {
    const params = catalogProductsQuerySchema.parse(query)
    return await requestCatalog('/catalog/products', catalogProductsResponseSchema, params, signal)
  } catch (error: unknown) {
    throw normalizeCatalogError(error)
  }
}

export async function getCatalogProductBySlug(slug: string, signal?: AbortSignal): Promise<CatalogProductDetail> {
  try {
    const validSlug = catalogSlugSchema.parse(slug)
    return await requestCatalog(`/catalog/products/${validSlug}`, catalogProductDetailSchema, undefined, signal)
  } catch (error: unknown) {
    throw normalizeCatalogError(error)
  }
}

export async function getCatalogBundles(query: { page?: number; limit?: number; search?: string } = {}, signal?: AbortSignal) {
  try {
    const params = { ...bundlesQuerySchema.parse(query), contractVersion: BUNDLE_CONTRACT_VERSION }
    return await requestCatalog('/catalog/bundles', bundlesResponseSchema, params, signal, true)
  } catch (error: unknown) { throw normalizeCatalogError(error) }
}
export async function getCatalogBundle(slug: string, signal?: AbortSignal) {
  try {
    return await requestCatalog(`/catalog/bundles/${bundleSlugSchema.parse(slug)}`, bundleDetailSchema, { contractVersion: BUNDLE_CONTRACT_VERSION }, signal, true)
  } catch (error: unknown) { throw normalizeCatalogError(error) }
}
