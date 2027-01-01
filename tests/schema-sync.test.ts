import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { afterEach, expect, test, vi } from 'vitest'
import { empty, type Diagnostic } from '../src/domain/schema/types'
import { useSchemaSync } from '../src/features/editor/composables/useSchemaSync'
import { useEditorStore } from '../src/features/editor/stores/editor'
import { useSettingsStore } from '../src/features/settings/stores/settings'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('only the latest edit can publish parser results, even if an earlier error arrives late', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  setActivePinia(createPinia())
  const editor = useEditorStore()
  const delay = useSettingsStore().delay
  const earlier = Promise.withResolvers<{ error: Diagnostic }>()
  const parse = vi.fn().mockReturnValueOnce(earlier.promise).mockResolvedValue({ schema: empty() })
  const scope = effectScope()
  const sync = scope.run(() => useSchemaSync(parse))!

  sync.edit('T')
  sync.edit('Ta')
  await vi.advanceTimersByTimeAsync(delay - 1)
  expect(parse).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(1)
  expect(parse).toHaveBeenCalledExactlyOnceWith('Ta')
  await vi.advanceTimersByTimeAsync(149)
  expect(editor.spinner).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  expect(editor.spinner).toBe(true)

  sync.edit('// valid')
  expect(editor.spinner).toBe(false)
  await vi.advanceTimersByTimeAsync(delay)
  earlier.resolve({ error: { line: 1, column: 1, message: 'Stale error' } })
  await earlier.promise
  expect(editor.valid).toBe('// valid')
  expect(editor.error).toBeUndefined()
  expect(editor.parsing).toBe(false)

  sync.edit('pending')
  scope.stop()
  await vi.advanceTimersByTimeAsync(delay)
  expect(parse).toHaveBeenCalledTimes(2)
})
