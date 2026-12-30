import type { Diagnostic, Schema } from '@/domain/schema/types'

type Response = { schema: Schema; error?: never } | { error: Diagnostic; schema?: never }

export function createParserClient() {
  const requests = new Map<number, (value: Response) => void>()
  let worker: Worker | undefined
  let serial = 0
  let disposed = false

  function reset() {
    worker?.terminate()
    worker = undefined
    for (const finish of requests.values()) {
      finish({ error: { line: 1, column: 1, message: 'Parser unavailable. Edit to retry.' } })
    }
    requests.clear()
  }

  function connect() {
    if (worker || disposed) return
    try {
      const current = new Worker(new URL('../../workers/parse.ts', import.meta.url), {
        type: 'module',
      })
      worker = current
      current.onmessage = ({ data }) => {
        requests.get(data.id)?.(data)
        requests.delete(data.id)
      }
      current.onerror = current.onmessageerror = () => {
        if (worker === current) reset()
      }
    } catch {
      reset()
    }
  }

  function parseSource(source: string): Promise<Response> {
    return new Promise((resolve) => {
      const id = ++serial
      connect()
      requests.set(id, resolve)
      if (!worker) return reset()
      try {
        worker.postMessage({ id, source })
      } catch {
        reset()
      }
    })
  }

  function dispose() {
    disposed = true
    reset()
  }

  // Compile the parser in parallel with the first render and IndexedDB restore.
  connect()
  return { parseSource, dispose }
}
