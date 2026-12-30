import type { Diagnostic, Schema } from '../domain/model'
type Response = { schema: Schema; error?: never } | { error: Diagnostic; schema?: never }
let worker: Worker | undefined
let serial = 0
const requests = new Map<number, (value: Response) => void>()
export function parseSource(source: string): Promise<Response> {
  return new Promise((resolve) => {
    const id = ++serial
    requests.set(id, resolve)
    function fail() {
      worker?.terminate()
      worker = undefined
      for (const finish of requests.values())
        finish({ error: { line: 1, column: 1, message: 'Parser unavailable. Edit to retry.' } })
      requests.clear()
    }
    try {
      if (!worker) {
        worker = new Worker(new URL('../workers/parse.ts', import.meta.url), { type: 'module' })
        worker.onmessage = ({ data }) => {
          requests.get(data.id)?.(data)
          requests.delete(data.id)
        }
        worker.onerror = fail
      }
      worker.postMessage({ id, source })
    } catch {
      fail()
    }
  })
}
