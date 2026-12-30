import { fit, zoom } from '@/domain/diagram/geometry'
import { origin, type Size, type View } from '@/domain/diagram/types'
import { useViewportStore } from '../stores/viewport'
import { useDiagramStore } from '../stores/diagram'

export function useCanvasNavigation() {
  const viewport = useViewportStore()
  const diagram = useDiagramStore()
  function navigate(view: View) {
    viewport.needFit = false
    viewport.view = view
  }
  function zoomBy(
    factor: number,
    center = { x: viewport.size.width / 2, y: viewport.size.height / 2 },
  ) {
    navigate(zoom(viewport.view, center, viewport.view.scale * factor))
  }
  function fitAll() {
    if (!diagram.boxes.length) return
    const { width, height } = viewport.size
    if (!width) {
      viewport.needFit = true
      return
    }
    const pad = height > 300 ? Math.min(80, height * 0.135) : 30
    navigate(fit(diagram.extent, viewport.size, 38, pad))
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
  return { navigate, zoomBy, fitAll, resize, reset: () => navigate(origin()) }
}
