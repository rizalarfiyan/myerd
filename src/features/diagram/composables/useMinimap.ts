import { computed, shallowRef } from 'vue'
import { useStorage } from '@vueuse/core'
import { useViewportStore } from '../stores/viewport'
import { useDiagramStore } from '../stores/diagram'
import { useCanvasNavigation } from './useCanvasNavigation'
import { clamp, visibleRect, union } from '@/domain/diagram/navigation'
import { fit } from '@/domain/diagram/geometry'
import type { Point, View } from '@/domain/diagram/types'

export function useMinimap() {
  const diagram = useDiagramStore(),
    viewport = useViewportStore()
  const { navigate } = useCanvasNavigation()
  const position = useStorage('myerd-minimap', { x: 1, y: 1 })
  const size = computed(() =>
    viewport.size.height < 650 || viewport.size.width < 600
      ? { width: 128, height: 80 }
      : { width: 170, height: 106 },
  )
  const travel = computed(() => ({
    x: Math.max(0, viewport.size.width - size.value.width - 34),
    y: Math.max(0, viewport.size.height - size.value.height - 56),
  }))
  const style = computed(() => ({
    left: 16 + position.value.x * travel.value.x + 'px',
    top: 16 + position.value.y * travel.value.y + 'px',
  }))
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
  let grip: Point | undefined
  function grab(e: PointerEvent) {
    if (e.button || !e.isPrimary) return
    const handle = e.currentTarget as HTMLElement
    handle.setPointerCapture(e.pointerId)
    grip = {
      x: e.clientX - position.value.x * travel.value.x,
      y: e.clientY - position.value.y * travel.value.y,
    }
  }
  function move(e: PointerEvent) {
    if (!grip || !e.isPrimary) return
    position.value = {
      x: clamp((e.clientX - grip.x) / Math.max(1, travel.value.x), 0, 1),
      y: clamp((e.clientY - grip.y) / Math.max(1, travel.value.y), 0, 1),
    }
  }
  function release() {
    grip = undefined
  }
  function reset() {
    position.value = { x: 1, y: 1 }
  }
  return { style, size, frame, mini, start, pan, click, end, grab, move, release, reset }
}
