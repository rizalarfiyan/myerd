import { computed, shallowRef, watch, watchPostEffect } from 'vue'
import type { VueKonvaRef } from 'vue-konva'
import type { Stage } from 'konva/lib/Stage'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
import { useViewportStore } from '../stores/viewport'
import { drawTable } from '../rendering/paint'
import { drawGroup, drawNote } from '../rendering/annotations'
import { createScene, type ElementSpec } from '../rendering/scene'

const zero = { x: 0, y: 0 }
export function useCanvasScene() {
  const stageRef = shallowRef<VueKonvaRef<Stage>>()
  const scene = shallowRef<ReturnType<typeof createScene>>()
  const diagram = useDiagramStore(),
    settings = useSettingsStore(),
    viewport = useViewportStore(),
    selection = useSelectionStore()
  watch(
    stageRef,
    (ref, _, cleanup) => {
      if (!ref) return
      const controller = createScene(
        ref.getNode(),
        import.meta.env.VITE_DISABLE_KONVA_CACHE !== 'true',
      )
      scene.value = controller
      cleanup(() => {
        controller.destroy()
        scene.value = undefined
      })
    },
    { flush: 'post' },
  )
  const specs = computed<ElementSpec[]>(() => {
    const dark = settings.dark
    const result: ElementSpec[] = diagram.tables.map(({ box, table, color }) => ({
      box,
      // Keep rasters across unrelated edits. Source ranges and positions never affect pixels.
      appearance: JSON.stringify([
        dark,
        color,
        table.headerColor,
        box.width,
        table.columns.map((c) => [c.name, c.type, c.pk, c.fk, !!c.note]),
      ]),
      paint: (c) => drawTable(c, table, box, zero, color, dark, false),
    }))
    for (const card of diagram.cards)
      result.push({
        box: card,
        appearance: JSON.stringify([card.note.color, card.lines]),
        paint: (c) => drawNote(c, card, zero),
      })
    return result
  })
  const points = computed(() => ({ ...diagram.positions, ...diagram.notePositions }))
  watchPostEffect(() => {
    const dark = settings.dark,
      groups = diagram.groups
    scene.value?.backgroundAndLinks(
      (c) => groups.forEach((g) => drawGroup(c, g, dark)),
      diagram.lines,
      dark,
      viewport.labels,
    )
  })
  watchPostEffect(() => scene.value?.sync(specs.value, points.value, viewport.view, viewport.size))
  watchPostEffect(() => {
    const column = selection.column
    const table = diagram.tables.find((t) => t.box.id === selection.selected)
    scene.value?.select(
      selection.selected,
      table?.table.columns.findIndex((c) => c.id === column) ?? -1,
    )
  })
  return { stageRef, scene }
}
