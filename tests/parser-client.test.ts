import { afterEach, expect, test, vi } from 'vitest'
import { createParserClient } from '../src/services/parser/client'
import { empty } from '../src/domain/schema/types'

class ParserWorker {
  static instances: ParserWorker[] = []
  postMessage = vi.fn()
  terminate = vi.fn()
  onmessage!: (event: { data: { id: number; schema: ReturnType<typeof empty> } }) => void
  onerror!: () => void
  constructor() {
    ParserWorker.instances.push(this)
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  ParserWorker.instances.length = 0
})

test('the session warms its worker, retries failures and settles pending parses on disposal', async () => {
  vi.stubGlobal('Worker', ParserWorker)
  const parser = createParserClient()
  const original = ParserWorker.instances[0]!
  expect(original.postMessage).not.toHaveBeenCalled()
  const first = parser.parseSource('draft')
  original.onerror()
  expect((await first).error?.message).toContain('retry')
  expect(original.terminate).toHaveBeenCalledOnce()

  const retry = parser.parseSource('')
  const current = ParserWorker.instances[1]!
  const { id } = current.postMessage.mock.calls[0]![0]
  original.onerror()
  current.onmessage({ data: { id, schema: empty() } })
  expect((await retry).schema).toEqual(empty())
  const pending = parser.parseSource('draft')
  parser.dispose()
  expect((await pending).error).toBeDefined()
  expect((await parser.parseSource('late import')).error).toBeDefined()
  expect(current.terminate).toHaveBeenCalledOnce()
  expect(ParserWorker.instances).toHaveLength(2)
})
