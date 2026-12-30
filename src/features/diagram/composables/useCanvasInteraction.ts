import { wheelDelta } from '@/domain/diagram/navigation'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { ref, computed, type Ref } from 'vue'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useProjectStore } from '@/features/projects/stores/project'
import type { Point } from '@/domain/diagram/types'
import { useViewportStore } from '../stores/viewport'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
import { useCanvasNavigation } from './useCanvasNavigation'
export function useCanvasInteraction(el: Ref<HTMLElement | undefined>) {
  const projects = useProjectStore(),
    diagram = useDiagramStore(),
    selection = useSelectionStore()
  const viewport = useViewportStore(),
    view = computed(() => viewport.view)
  const settings = useSettingsStore()
  const { navigate, pan, zoomBy } = useCanvasNavigation()
  const { layout } = useWorkspaceSession()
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
    return diagram.boxes
      .slice()
      .reverse()
      .find((b) => {
        const t = diagram.visiblePositions[b.id]!
        return p.x >= t.x && p.y >= t.y && p.x <= t.x + b.width && p.y <= t.y + b.height
      })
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
  let drag: { id: string; start: Point; origin: Point; session: number } | undefined
  function down(e: PointerEvent) {
    if (e.button > 1 || !e.isPrimary) return
    el.value!.focus()
    const pan = selection.pan || space.value || e.button === 1
    const p = world(e),
      box = pan ? undefined : hit(p)
    if (!pan) selection.selected = box?.id ?? edge(p)?.ref.id ?? ''
    if (!pan && !box && e.pointerType !== 'touch') return
    if (box) layout.cancel()
    el.value!.setPointerCapture(e.pointerId)
    drag = {
      id: box?.id ?? '',
      session: projects.session,
      start: pointer(e),
      origin: box ? diagram.visiblePositions[box.id]! : view.value,
    }
  }
  function move(e: PointerEvent) {
    if (!drag) {
      hover.value = !!hit(world(e))
      return
    }
    if (drag.session !== projects.session) return
    const p = pointer(e),
      s = drag.id ? view.value.scale : 1
    const point = {
      x: drag.origin.x + (p.x - drag.start.x) / s,
      y: drag.origin.y + (p.y - drag.start.y) / s,
    }
    if (drag.id) selection.preview = { point, id: drag.id }
    else navigate({ ...point, scale: view.value.scale })
  }
  function end() {
    if (
      drag?.session === projects.session &&
      selection.preview &&
      diagram.positions[selection.preview.id]
    )
      diagram.positions = {
        ...diagram.positions,
        [selection.preview.id]: { ...selection.preview.point },
      }
    selection.preview = undefined
    drag = undefined
  }
  function wheel(e: WheelEvent) {
    const { x, y } = wheelDelta(e, viewport.size)
    if (e.ctrlKey || e.metaKey) return zoomBy(Math.exp(-(y || x) * 0.0015), pointer(e))
    const speed = settings.scrollSpeed / 100
    pan(x * speed, y * speed)
  }
  return { cursor, space, wheel, down, move, end }
}
