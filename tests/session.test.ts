import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { test, expect, vi, afterEach } from 'vitest'
import { useProjectRecord } from '../src/features/projects/composables/useProjectRecord'
import { useProjectStore } from '../src/features/projects/stores/project'
import { useEditorStore } from '../src/features/editor/stores/editor'
import { useSelectionStore } from '../src/features/diagram/stores/selection'
import { useKeyboardShortcuts } from '../src/composables/useKeyboardShortcuts'

afterEach(() => vi.unstubAllGlobals())
test('v1 projects round-trip through independent stores without leaking transient state', () => {
  setActivePinia(createPinia())
  const record = useProjectRecord()
  const legacy = {
    version: 1,
    id: 'old',
    name: 'Existing',
    created: 12,
    updated: 123,
    source: 'Table a {',
    valid: 'Table a {}',
    positions: { a: { x: 1, y: 2 } },
    colors: { a: 2 },
    view: { x: 12, y: 42, scale: 0.7 },
    grid: false,
    labels: true,
    mini: false,
    options: { direction: 'DOWN' as const, spacing: 30, gap: 60, padding: 10 },
  }
  record.restore(legacy, false)
  useSelectionStore().selected = 'a'
  expect(record.snapshot()).toEqual({ ...legacy, updated: expect.any(Number) })
  useEditorStore().source = 'draft'
  expect(legacy.source).toBe('Table a {')
  record.restore({ ...legacy, id: 'other' }, false)
  expect(useSelectionStore().selected).toBe('')
  expect(useEditorStore().source).toBe(legacy.source)
  setActivePinia(createPinia())
  expect(useProjectStore().session).toBe(0)
  expect(useEditorStore().source).toBe('')
})
test('disposing the workspace removes the global save handler', () => {
  setActivePinia(createPinia())
  const target = new EventTarget()
  vi.stubGlobal('window', target)
  const save = vi.fn(async () => true)
  const scope = effectScope()
  scope.run(() => useKeyboardShortcuts(save))
  const event = Object.assign(new Event('keydown'), { key: 's', ctrlKey: true })
  target.dispatchEvent(event)
  scope.stop()
  target.dispatchEvent(event)
  expect(save).toHaveBeenCalledTimes(1)
})
