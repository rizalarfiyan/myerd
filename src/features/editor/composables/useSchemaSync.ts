import { onScopeDispose } from 'vue'
import { reconcile } from '@/domain/diagram/geometry'
import type { Schema } from '@/domain/schema/types'
import type { createParserClient } from '@/services/parser/client'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useDiagramStore } from '@/features/diagram/stores/diagram'
import { useViewportStore } from '@/features/diagram/stores/viewport'
import { useSelectionStore } from '@/features/diagram/stores/selection'
import { useCanvasNavigation } from '@/features/diagram/composables/useCanvasNavigation'
import { useLayoutEngine } from '@/features/diagram/composables/useLayoutEngine'
import { useEditorStore } from '../stores/editor'
import { useSchemaStore } from '../stores/schema'

export function useSchemaSync(parseSource: ReturnType<typeof createParserClient>['parseSource']) {
  const editor = useEditorStore(),
    schema = useSchemaStore(),
    settings = useSettingsStore()
  const diagram = useDiagramStore(),
    viewport = useViewportStore(),
    selection = useSelectionStore()
  const layout = useLayoutEngine()
  const { fitAll } = useCanvasNavigation()
  let timer: number, spinnerTimer: number
  function stopSpinner() {
    clearTimeout(spinnerTimer)
    editor.spinner = false
  }
  function invalidate() {
    clearTimeout(timer)
    stopSpinner()
    editor.revision++
    layout.cancel()
  }
  onScopeDispose(invalidate)
  function apply(snapshot: Schema) {
    const initial =
      snapshot.tables.length > 0 && !snapshot.tables.some((t) => diagram.positions[t.id])
    schema.snapshot = snapshot
    selection.choose()
    const savedNotes = diagram.notePositions
    const newNotes =
      !diagram.boxes.length && !!diagram.cards.length && !Object.keys(savedNotes).length
    diagram.positions = reconcile(diagram.allBoxes, diagram.positions, diagram.options.spacing)
    diagram.hidden = diagram.hidden.filter((id) => Object.hasOwn(diagram.positions, id))
    diagram.reconcileNotes()
    const groups = new Set(snapshot.groups.map((g) => g.id))
    diagram.collapsedGroupIds = diagram.collapsedGroupIds.filter((id) => groups.has(id))
    diagram.tableDetailOverrides = Object.fromEntries(
      Object.entries(diagram.tableDetailOverrides).filter(([id]) => diagram.positions[id]),
    )
    diagram.collapsed = diagram.collapsed.filter((id) => diagram.positions[id])
    diagram.pinned = diagram.pinned.filter(
      (id) => diagram.positions[id] || diagram.notePositions[id],
    )
    if (initial || viewport.needFit || newNotes) fitAll()
    if (initial) layout.arrange({ initial: true, savedNotes })
  }
  function accept(snapshot: Schema) {
    stopSpinner()
    editor.parsing = false
    editor.error = undefined
    editor.valid = editor.source
    apply(snapshot)
  }
  async function validate(recover = false) {
    const revision = editor.revision
    editor.parsing = true
    stopSpinner()
    spinnerTimer = window.setTimeout(() => {
      editor.spinner = true
    }, 150)
    if (recover && editor.valid && editor.valid !== editor.source) {
      const draft = await parseSource(editor.valid)
      if (revision !== editor.revision) return
      if (draft.schema) apply(draft.schema)
    }
    const result = await parseSource(editor.source)
    if (revision !== editor.revision) return
    if (result.schema) return accept(result.schema)
    stopSpinner()
    editor.parsing = false
    editor.error = result.error
  }
  function edit(source: string) {
    if (source === editor.source) return
    invalidate()
    editor.source = source
    editor.parsing = true
    timer = window.setTimeout(validate, settings.delay)
  }
  return { layout, accept, invalidate, validate, edit }
}
