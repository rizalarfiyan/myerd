import { computed } from 'vue'
import type { Project } from '@/domain/project/project'
import { empty } from '@/domain/schema/types'
import { useDiagramStore } from '@/features/diagram/stores/diagram'
import { useSelectionStore } from '@/features/diagram/stores/selection'
import { useViewportStore } from '@/features/diagram/stores/viewport'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useProjectStore } from '../stores/project'

export function useProjectRecord() {
  const projects = useProjectStore(),
    editor = useEditorStore(),
    schema = useSchemaStore()
  const diagram = useDiagramStore(),
    viewport = useViewportStore(),
    selection = useSelectionStore()
  // Observe durable values only. A drag preview or worker status never schedules a write.
  const savedNotes = computed(() => {
    if (!Object.keys(diagram.notePositions).length) return {}
    return { notePositions: diagram.notePositions }
  })
  const presentation = computed(() => {
    const extra: Partial<Project> = {}
    if (diagram.detailLevel !== 'all') extra.detailLevel = diagram.detailLevel
    if (Object.keys(diagram.tableDetailOverrides).length)
      extra.tableDetailOverrides = diagram.tableDetailOverrides
    if (diagram.collapsedGroupIds.length) extra.collapsedGroupIds = diagram.collapsedGroupIds
    if (diagram.pinned.length) extra.pinned = diagram.pinned
    if (diagram.collapsed.length) extra.collapsed = diagram.collapsed
    if (!diagram.showNotes) extra.showNotes = false
    if (!diagram.showGroups) extra.showGroups = false
    return extra
  })
  const fields = computed(() => ({
    id: projects.id,
    name: projects.name,
    created: projects.created,
    version: 1,
    source: editor.source,
    valid: editor.valid === editor.source ? '' : editor.valid,
    positions: diagram.positions,
    ...savedNotes.value,
    ...presentation.value,
    ...(diagram.hidden.length ? { hidden: diagram.hidden } : {}),
    colors: diagram.colors,
    options: diagram.options,
    view: { ...viewport.view },
    grid: viewport.grid,
    mini: viewport.mini,
    labels: viewport.labels,
  }))
  function snapshot(): Project {
    return structuredClone({ ...fields.value, updated: Date.now() })
  }
  function restore(record: Project, first: boolean) {
    const p = structuredClone(record)
    projects.activate(p)
    editor.$patch({
      source: p.source,
      valid: p.valid,
      error: undefined,
      line: 1,
      selected: 0,
      column: 1,
    })
    schema.snapshot = empty()
    selection.$reset()
    diagram.detailLevel = p.detailLevel ?? 'all'
    diagram.tableDetailOverrides = p.tableDetailOverrides ?? {}
    diagram.collapsedGroupIds = p.collapsedGroupIds ?? []
    diagram.pinned = p.pinned ?? []
    diagram.collapsed = p.collapsed ?? []
    diagram.showNotes = p.showNotes ?? true
    diagram.showGroups = p.showGroups ?? true
    diagram.hidden = p.hidden ?? []
    diagram.notePositions = p.notePositions ?? {}
    diagram.positions = p.positions
    diagram.colors = p.colors
    diagram.options = p.options
    diagram.routes = {}
    viewport.$patch({ view: p.view, grid: p.grid, mini: p.mini, labels: p.labels, needFit: first })
  }
  return { fields, snapshot, restore }
}
