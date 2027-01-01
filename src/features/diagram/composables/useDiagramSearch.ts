import { computed, ref, watch } from 'vue'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { sections, searchRows, type Scope, type Grouping } from '@/domain/schema/search'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
import { useCanvasNavigation } from './useCanvasNavigation'

export function useDiagramSearch() {
  const query = ref(''),
    grouping = ref<Grouping>('Schema'),
    scope = ref<Scope>('All')
  const toggled = ref(new Set<string>())
  const schema = useSchemaStore(),
    diagram = useDiagramStore(),
    selection = useSelectionStore()
  const { layout } = useWorkspaceSession()
  const { focusTable } = useCanvasNavigation()
  const groups = computed(() => sections(schema.snapshot, grouping.value))
  const rows = computed(() => searchRows(groups.value, query.value, scope.value, toggled.value))
  const matches = computed(() => rows.value.filter((r) => r.match))
  const index = ref(0)
  const current = computed(() => matches.value[index.value])
  watch([query, scope, grouping, groups], () => {
    toggled.value.clear()
  })
  watch(rows, () => {
    index.value = 0
  })
  function expand(key: string) {
    if (toggled.value.has(key)) toggled.value.delete(key)
    else toggled.value.add(key)
  }
  function step(delta: number) {
    const count = matches.value.length
    if (count) index.value = (index.value + delta + count) % count
  }
  function setHidden(ids: string[]) {
    layout.cancel()
    diagram.hidden = ids
    selection.choose()
  }
  function toggle(ids: string[]) {
    const next = new Set(diagram.hidden)
    const hidden = ids.every((id) => next.has(id))
    for (const id of ids) {
      if (hidden) next.delete(id)
      else next.add(id)
    }
    setHidden([...next])
  }
  function focus(row = current.value) {
    if (!row) return
    const id = row.ids[0]!
    if (diagram.excluded.has(id)) toggle([id])
    if (row.column && diagram.collapsed.includes(id)) {
      layout.cancel()
      diagram.collapsed = diagram.collapsed.filter((key) => key !== id)
      diagram.routes = {}
    }
    selection.choose([id], row.column)
    index.value = Math.max(0, matches.value.indexOf(row))
    focusTable(id, row.column)
  }
  return {
    query,
    grouping,
    scope,
    rows,
    matches,
    current,
    expand,
    step,
    focus,
    toggle,
    showAll: () => setHidden([]),
  }
}
