import { computed, shallowRef } from 'vue'
import { useViewportStore } from '../stores/viewport'
import { useDiagramStore } from '../stores/diagram'
import { useCanvasNavigation } from './useCanvasNavigation'
import { visibleRect, union } from '@/domain/diagram/navigation'
import { fit } from '@/domain/diagram/geometry'
import type { Point, View } from '@/domain/diagram/types'

export function useMinimap() {
  const diagram = useDiagramStore(),
    viewport = useViewportStore()
  const { navigate } = useCanvasNavigation()
  const size = computed(() =>
    viewport.size.height < 650 || viewport.size.width < 600
      ? { width: 128, height: 80 }
      : { width: 170, height: 106 },
  )
  const frame = computed(() => visibleRect(viewport.view, viewport.size))
  const frozen = shallowRef<View>()
  const mini = computed(
    () => frozen.value ?? fit(union(diagram.extent, frame.value), size.value, 8),
  )
  let offset: Point | undefined
  let startPoint: Point | undefined
  function world(event: PointerEvent) {
    const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect()
    const { x, y, scale } = mini.value
    return {
      x: (((event.clientX - rect.left) * size.value.width) / rect.width - x) / scale,
      y: (((event.clientY - rect.top) * size.value.height) / rect.height - y) / scale,
    }
  }
  function pan(event: PointerEvent) {
    if (!offset || !event.isPrimary) return
    if (startPoint && Math.hypot(event.clientX - startPoint.x, event.clientY - startPoint.y) < 2)
      return
    startPoint = undefined
    const p = world(event)
    const scale = viewport.view.scale
    navigate({ x: -(p.x - offset.x) * scale, y: -(p.y - offset.y) * scale, scale })
  }
  function start(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return
    const svg = event.currentTarget as SVGSVGElement
    svg.setPointerCapture(event.pointerId)
    frozen.value = mini.value
    startPoint = { x: event.clientX, y: event.clientY }
    const p = world(event)
    const { x, y, width, height } = frame.value
    const inside = p.x >= x && p.x <= x + width && p.y >= y && p.y <= y + height
    offset = inside ? { x: p.x - x, y: p.y - y } : { x: width / 2, y: height / 2 }
  }
  function click(event: PointerEvent) {
    if (!startPoint) return
    const { width, height } = frame.value
    offset = { x: width / 2, y: height / 2 }
    startPoint = undefined
    pan(event)
  }
  function end() {
    startPoint = undefined
    frozen.value = undefined
    offset = undefined
  }
  return { size, frame, mini, start, pan, click, end }
}
