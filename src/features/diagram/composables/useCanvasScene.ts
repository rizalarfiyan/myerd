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

import { useDocumentVisibility, usePreferredReducedMotion } from '@vueuse/core'
import { drawPin } from '../rendering/overlay'
const zero = { x: 0, y: 0 }
export function useCanvasScene() {
  const visibility = useDocumentVisibility(),
    motion = usePreferredReducedMotion()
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
    const dark = settings.dark,
      locked = diagram.locked
    const result: ElementSpec[] = diagram.tables.map(({ box, table, color }) => ({
      box,
      // Keep rasters across unrelated edits. Source ranges and positions never affect pixels.
      appearance: JSON.stringify([
        dark,
        color,
        table.headerColor,
        box.width,
        box.height,
        box.metadata,
        locked.has(box.id),
        table.columns.map((c) => [c.name, c.type, c.pk, c.fk, !!c.note, c.required, c.enumId]),
      ]),
      paint: (c) => {
        drawTable(c, table, box, zero, color, dark, false)
        if (locked.has(box.id)) drawPin(c, box.width - 44, '#087d73')
      },
    }))
    for (const g of diagram.foldedGroups)
      result.push({
        box: g,
        appearance: JSON.stringify([
          dark,
          g.color,
          g.group.name,
          g.group.members.length,
          !!g.group.note,
          g.locked,
        ]),
        paint: (c) => drawGroup(c, { ...g, ...zero }, dark),
      })
    for (const card of diagram.cards)
      result.push({
        box: card,
        appearance: JSON.stringify([card.note.color, card.lines, locked.has(card.id)]),
        paint: (c) => {
          drawNote(c, card, zero)
          if (locked.has(card.id)) drawPin(c, card.width - 18, '#087d73')
        },
      })
    return result
  })
  const points = computed(() => ({ ...diagram.points, ...diagram.notePositions }))
  watchPostEffect(() => {
    const dark = settings.dark,
      groups = diagram.groups.filter((g) => !g.collapsed)
    scene.value?.backgroundAndLinks(groups, diagram.lines, dark, viewport.labels)
  })
  watchPostEffect(() => scene.value?.sync(specs.value, points.value, viewport.view, viewport.size))
  watchPostEffect(() => {
    const column = selection.column
    const table = diagram.tables.find((t) => t.box.id === selection.selected)
    scene.value?.select({
      ids: new Set(selection.ids),
      primary: selection.selected,
      relationship: selection.relationship,
      column: table?.table.columns.findIndex((c) => c.id === column) ?? -1,
      highlight: settings.highlight,
      animate: settings.animate && motion.value !== 'reduce' && visibility.value === 'visible',
    })
  })
  return { stageRef, scene }
}
