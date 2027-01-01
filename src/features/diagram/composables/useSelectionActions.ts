import { computed } from 'vue'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useSelectionStore } from '../stores/selection'
import { useDiagramStore } from '../stores/diagram'

function toggleSet(current: string[], ids: string[]) {
  const updated = new Set(current)
  const remove = ids.every((id) => updated.has(id))
  for (const id of ids) {
    if (remove) updated.delete(id)
    else updated.add(id)
  }
  return [...updated]
}
export function useSelectionActions() {
  const diagram = useDiagramStore(),
    selection = useSelectionStore()
  const { layout } = useWorkspaceSession()
  const pinned = computed(
    () =>
      selection.ids.length > 0 &&
      diagram.members(selection.ids).every((id) => diagram.locked.has(id)),
  )
  function pin() {
    if (!selection.ids.length) return
    layout.cancel()
    diagram.pinned = toggleSet(diagram.pinned, diagram.members(selection.ids))
  }
  function collapse(ids = selection.ids) {
    const groups = ids.filter((id) => diagram.groups.some((g) => g.id === id))
    if (groups.length) {
      layout.cancel()
      diagram.collapsedGroupIds = toggleSet(diagram.collapsedGroupIds, groups)
      diagram.routes = {}
      selection.choose()
    }
    const tables = ids.filter((id) => !!diagram.positions[id])
    if (!tables.length) return
    layout.cancel()
    const folded = new Set(diagram.boxes.filter((b) => b.collapsed).map((b) => b.id))
    if (tables.every((id) => folded.has(id))) {
      const ids = new Set(tables)
      diagram.collapsed = diagram.collapsed.filter((id) => !ids.has(id))
      const stillFolded = diagram.boxes.filter((b) => ids.has(b.id) && b.collapsed)
      if (stillFolded.length)
        diagram.setDetail(
          stillFolded.map((b) => b.id),
          'all',
        )
    } else diagram.collapsed = [...new Set([...diagram.collapsed, ...tables])]
    selection.column = ''
    diagram.routes = {}
  }
  function all() {
    selection.choose([...diagram.boxes, ...diagram.cards].map((b) => b.id))
  }
  return { pin, collapse, pinned, all }
}
