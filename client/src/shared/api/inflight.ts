type Pending = { controller: AbortController; promise: Promise<unknown>; users: number }
const pending = new Map<string, Pending>()

// Only concurrent work is shared; responses are never retained as a price cache.
export function requestInFlight<T>(key: string, request: (signal: AbortSignal) => Promise<T>, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) return Promise.reject(new DOMException('Solicitud cancelada', 'AbortError'))
  let entry = pending.get(key)
  if (!entry || entry.controller.signal.aborted) {
    const controller = new AbortController()
    entry = { controller, users: 0, promise: request(controller.signal) }
    pending.set(key, entry)
    const current = entry
    void entry.promise.finally(() => { if (pending.get(key) === current) pending.delete(key) }).catch(() => {})
  }
  const current = entry
  current.users++
  return new Promise<T>((resolve, reject) => {
    let settled = false
    const finish = () => {
      if (settled) return false
      settled = true; signal?.removeEventListener('abort', abort); current.users--
      queueMicrotask(() => { if (!current.users) current.controller.abort() })
      return true
    }
    const abort = () => { if (finish()) reject(new DOMException('Solicitud cancelada', 'AbortError')) }
    signal?.addEventListener('abort', abort, { once: true })
    current.promise.then(value => { if (finish()) resolve(value as T) }, error => { if (finish()) reject(error) })
  })
}
