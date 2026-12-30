import { computed } from 'vue'
import { constrain } from '@/domain/diagram/navigation'
import { fit, zoom } from '@/domain/diagram/geometry'
import { origin, type Size, type View } from '@/domain/diagram/types'
import { useViewportStore } from '../stores/viewport'
import { useDiagramStore } from '../stores/diagram'

export function useCanvasNavigation() {
  const viewport = useViewportStore()
  const diagram = useDiagramStore()
  const fitted = computed(() => {
    const height = viewport.size.height
    const pad = height > 300 ? Math.min(80, height * 0.135) : 30
    return fit(diagram.extent, viewport.size, 38, pad)
  })
  // Large diagrams must still fit below the normal 10% floor.
  const minimum = computed(() => Math.min(0.1, fitted.value.scale))
  function navigate(view: View) {
    viewport.needFit = false
    const extent = diagram.boxes.length
      ? diagram.extent
      : { x: 0, y: 0, width: viewport.size.width, height: viewport.size.height }
    viewport.view = constrain(view, viewport.size, extent)
  }
  function pan(dx: number, dy: number) {
    const { x, y, scale } = viewport.view
    navigate({ x: x - dx, y: y - dy, scale })
  }
  function focusTable(id: string) {
    const box = diagram.boxes.find((b) => b.id === id),
      point = diagram.positions[id]
    if (!box || !point) return
    navigate(fit({ ...box, ...point }, viewport.size, 48, 72))
  }
  function zoomBy(
    factor: number,
    center = { x: viewport.size.width / 2, y: viewport.size.height / 2 },
  ) {
    navigate(zoom(viewport.view, center, Math.max(minimum.value, viewport.view.scale * factor)))
  }
  function fitAll() {
    if (!diagram.boxes.length) return
    const { width } = viewport.size
    if (!width) {
      viewport.needFit = true
      return
    }
    navigate(fitted.value)
  }
  function resize(size: Size) {
    const old = viewport.size
    viewport.size = size
    if (viewport.needFit) return fitAll()
    if (!old.width || !old.height) return
    const v = viewport.view
    navigate({
      ...v,
      x: v.x + (size.width - old.width) / 2,
      y: v.y + (size.height - old.height) / 2,
    })
  }
  return {
    minimum,
    pan,
    focusTable,
    navigate,
    zoomBy,
    fitAll,
    resize,
    reset: () => navigate(origin()),
  }
}
