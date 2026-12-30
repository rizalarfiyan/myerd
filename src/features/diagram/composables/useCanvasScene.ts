import { computed } from 'vue'
import type { Context } from 'konva/lib/Context'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
import { useViewportStore } from '../stores/viewport'
import { drawTable, drawLine } from '../rendering/paint'

export function useCanvasScene() {
  const diagram = useDiagramStore(),
    selection = useSelectionStore(),
    viewport = useViewportStore(),
    settings = useSettingsStore()
  const tables = computed(() =>
    diagram.tables.map(({ box, table, color }) => {
      const p = diagram.visiblePositions[box.id]!,
        dark = settings.dark,
        selected = selection.selected === box.id
      return {
        id: box.id,
        listening: false,
        sceneFunc: (ctx: Context) =>
          drawTable(ctx._context, table, box, p, color, dark, selected, false),
      }
    }),
  )
  const edges = computed(() => {
    const data = diagram.previewLines,
      dark = settings.dark,
      labels = viewport.labels,
      selected = selection.selected
    return {
      listening: false,
      sceneFunc(ctx: Context) {
        for (const line of data)
          drawLine(ctx._context, line, dark, labels, selected === line.ref.id, false)
      },
    }
  })
  return { tables, edges }
}
