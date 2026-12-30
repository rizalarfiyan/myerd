import type { Point, Size, View } from './types'
export const maxZoom = 3
export const minZoom = 0.0001
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
type Rect = Point & Size
// Retain a reachable strip at all four edges, even at fit scale.
export function constrain(view: View, size: Size, extent: Rect): View {
  const scale = clamp(view.scale, minZoom, maxZoom)
  function axis(start: number, length: number, span: number, offset: number) {
    const inset = Math.min(48, span / 2)
    return clamp(offset, inset - (start + length) * scale, span - inset - start * scale)
  }
  return {
    scale,
    x: axis(extent.x, extent.width, size.width, view.x),
    y: axis(extent.y, extent.height, size.height, view.y),
  }
}
export function wheelDelta(
  event: Pick<WheelEvent, 'deltaMode' | 'deltaX' | 'deltaY' | 'shiftKey'>,
  size: Size,
) {
  let x = event.deltaX,
    y = event.deltaY
  if (event.deltaMode === 1) {
    x *= 16
    y *= 16
  }
  if (event.deltaMode === 2) {
    x *= size.width
    y *= size.height
  }
  if (event.shiftKey && !x) return { x: y, y: 0 }
  return { x, y }
}
export function visibleRect(view: View, size: Size): Rect {
  return {
    x: -view.x / view.scale,
    y: -view.y / view.scale,
    width: size.width / view.scale,
    height: size.height / view.scale,
  }
}
export function union(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x),
    y = Math.min(a.y, b.y)
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  }
}
