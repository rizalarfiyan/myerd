import { useNavigation } from '@/features/editor/composables/useEditorNavigation'
import { useSelectionActions } from './useSelectionActions'
import { header } from '@/domain/diagram/geometry'
import { wheelDelta } from '@/domain/diagram/navigation'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { ref, computed, type Ref } from 'vue'
import { useDiagramDrag, type SceneRef } from './useDiagramDrag'
import { useDiagramHover } from './useDiagramHover'
import type { Point } from '@/domain/diagram/types'
import { useViewportStore } from '../stores/viewport'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
import { useCanvasNavigation } from './useCanvasNavigation'
export function useCanvasInteraction(el: Ref<HTMLElement | undefined>, scene: SceneRef) {
  const diagram = useDiagramStore(),
    selection = useSelectionStore()
  const viewport = useViewportStore(),
    view = computed(() => viewport.view)
  const settings = useSettingsStore()
  const { pan, zoomBy } = useCanvasNavigation()
  const drag = useDiagramDrag(scene),
    hint = useDiagramHover(scene)
  const { collapse } = useSelectionActions(),
    navigation = useNavigation()
  const space = ref(false),
    hover = ref(false)
  const cursor = computed(() => {
    if (selection.pan || space.value) return 'grab'
    return hover.value ? 'move' : 'default'
  })
  function pointer(e: MouseEvent) {
    const r = el.value!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  function world(e: MouseEvent) {
    const p = pointer(e),
      v = view.value
    return { x: (p.x - v.x) / v.scale, y: (p.y - v.y) / v.scale }
  }
  function hit(p: Point) {
    for (const boxes of [diagram.cards, diagram.boxes]) {
      for (let index = boxes.length - 1; index >= 0; index--) {
        const b = boxes[index]!
        const t = diagram.points[b.id] ?? diagram.notePositions[b.id]
        if (t && p.x >= t.x && p.y >= t.y && p.x <= t.x + b.width && p.y <= t.y + b.height) return b
      }
    }
  }
  function edge(p: Point) {
    const margin = 7 / view.value.scale
    return diagram.lines.find(({ points: a }) => {
      for (let i = 2; i < a.length; i += 2) {
        if (
          p.x >= Math.min(a[i - 2]!, a[i]!) - margin &&
          p.x <= Math.max(a[i - 2]!, a[i]!) + margin &&
          p.y >= Math.min(a[i - 1]!, a[i + 1]!) - margin &&
          p.y <= Math.max(a[i - 1]!, a[i + 1]!) + margin
        )
          return true
      }
      return false
    })
  }
  function groupAt(p: Point, box?: { id: string }) {
    for (let index = diagram.groups.length - 1; index >= 0; index--) {
      const g = diagram.groups[index]!
      if (box) {
        if (box.id === g.id) return g
        continue
      }
      if (
        !g.collapsed &&
        p.x >= g.x + 6 &&
        p.x <= g.x + g.width - 4 &&
        p.y >= g.y &&
        p.y <= g.y + Math.min(32, g.height)
      )
        return g
    }
  }
  function down(e: PointerEvent) {
    if (e.button > 1 || !e.isPrimary) return
    el.value!.focus()
    hint.clear()
    const p = world(e),
      panning = selection.pan || space.value || e.button === 1
    const box = panning ? undefined : hit(p)
    const add = e.shiftKey || e.ctrlKey || e.metaKey
    const group = !panning && groupAt(p, box)
    if (group) {
      if (p.x >= group.x + group.width - 34 && p.y <= group.y + 36) return collapse([group.id])
      if (group.locked && !group.collapsed) return hint.show(p, box, true)
      if (group.collapsed && add) return selection.toggle(group.id)
      if (!group.collapsed)
        selection.choose(group.group.members.filter((id) => !diagram.excluded.has(id)))
      else if (!selection.ids.includes(group.id)) selection.choose([group.id])
      if (group.locked) return hint.show(p, box, true)
      drag.begin('move', pointer(e), false, group.id)
    } else if (box) {
      const origin = diagram.positions[box.id]
      if (origin && p.y < origin.y + header && p.x >= origin.x + box.width - 34) {
        collapse([box.id])
        return
      }
      if (add) selection.toggle(box.id)
      else if (!selection.ids.includes(box.id)) selection.choose([box.id])
      if (diagram.locked.has(box.id) || !selection.ids.includes(box.id)) {
        if (e.pointerType === 'touch') hint.show(p, box, true)
        return
      }
      drag.begin('move', pointer(e))
    } else if (panning) drag.begin('pan', pointer(e))
    else {
      const line = edge(p)
      if (line) {
        selection.choose([], '', line.ref.id)
        return
      }
      if (!add) selection.choose()
      drag.begin(e.pointerType === 'touch' ? 'pan' : 'box', pointer(e), add)
    }
    el.value!.setPointerCapture(e.pointerId)
  }
  function doubleClick(e: MouseEvent) {
    if (selection.pan || space.value) return
    const p = world(e),
      hitColumn = hint.columnAt(p, hit(p))
    if (!hitColumn) return
    hint.clear()
    selection.choose([hitColumn.table.id], hitColumn.column.id)
    navigation.reveal(hitColumn.column)
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary) return
    if (drag.active()) return drag.move(pointer(e), e.altKey)
    const p = world(e),
      box = hit(p)
    hover.value = !!box || !!groupAt(p)
    hint.show(p, box)
  }
  function end(e: PointerEvent) {
    if (!e.isPrimary) return
    const tapped = drag.active() && !drag.moved()
    drag.end()
    if (tapped && !space.value && !selection.pan) {
      const p = world(e)
      hint.show(p, hit(p), true)
    }
  }
  function escape() {
    drag.cancel()
    hint.clear()
  }
  function wheel(e: WheelEvent) {
    if (drag.active()) return
    const { x, y } = wheelDelta(e, viewport.size)
    if (e.ctrlKey || e.metaKey) return zoomBy(Math.exp(-(y || x) * 0.0015), pointer(e))
    const speed = settings.scrollSpeed / 100
    pan(x * speed, y * speed)
  }
  return {
    note: hint.note,
    leave: hint.leave,
    keep: hint.keep,
    doubleClick,
    escape,
    cancel: drag.cancel,
    cursor,
    space,
    wheel,
    down,
    move,
    end,
  }
}
