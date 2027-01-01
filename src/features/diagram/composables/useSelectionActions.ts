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
    () => selection.ids.length > 0 && selection.ids.every((id) => diagram.locked.has(id)),
  )
  function pin() {
    if (!selection.ids.length) return
    layout.cancel()
    diagram.pinned = toggleSet(diagram.pinned, selection.ids)
  }
  function collapse(ids = selection.ids) {
    const tables = ids.filter((id) => !!diagram.positions[id])
    if (!tables.length) return
    layout.cancel()
    diagram.collapsed = toggleSet(diagram.collapsed, tables)
    selection.column = ''
    diagram.routes = {}
  }
  function all() {
    selection.choose([...diagram.boxes, ...diagram.cards].map((b) => b.id))
  }
  return { pin, collapse, pinned, all }
}
