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
    hint = useDiagramHover()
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
        const t = diagram.positions[b.id] ?? diagram.notePositions[b.id]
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
  function down(e: PointerEvent) {
    if (e.button > 1 || !e.isPrimary) return
    el.value!.focus()
    hint.clear()
    const p = world(e),
      panning = selection.pan || space.value || e.button === 1
    const box = panning ? undefined : hit(p)
    if (!panning) {
      selection.selected = box?.id ?? edge(p)?.ref.id ?? ''
      selection.column = ''
      if (!box && e.pointerType !== 'touch') return
    }
    el.value!.setPointerCapture(e.pointerId)
    drag.begin(box?.id ?? '', pointer(e))
  }
  function move(e: PointerEvent) {
    if (!e.isPrimary) return
    if (drag.active()) return drag.move(pointer(e))
    const p = world(e),
      box = hit(p)
    hover.value = !!box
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
    hint.clear()
    if (drag.active()) return
    const { x, y } = wheelDelta(e, viewport.size)
    if (e.ctrlKey || e.metaKey) return zoomBy(Math.exp(-(y || x) * 0.0015), pointer(e))
    const speed = settings.scrollSpeed / 100
    pan(x * speed, y * speed)
  }
  return {
    note: hint.note,
    leave: hint.clear,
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
