import type { Shape } from 'konva/lib/Shape'
import type { Size } from '@/domain/diagram/types'

// Cap total raster area. Konva allocates additional hit and filter buffers.
const limit = 4_000_000
const padding = 24
export function createShapeCache() {
  const entries = new Map<Shape, { pixels: number; ratio: number }>()
  let used = 0
  function remove(node: Shape) {
    const entry = entries.get(node)
    if (!entry) return
    node.clearCache()
    entries.delete(node)
    used -= entry.pixels
  }
  function update(node: Shape, box: Size, ratio: number) {
    const width = box.width + padding * 2,
      height = box.height + padding * 2
    const pixels = width * height * ratio ** 2
    if (!ratio || pixels > limit || Math.max(width, height) * ratio > 8192) return remove(node)
    if (entries.get(node)?.ratio === ratio) return
    remove(node)
    if (used + pixels > limit) return
    node.cache({
      x: -padding,
      y: -padding,
      width,
      height,
      pixelRatio: ratio,
      hitCanvasPixelRatio: 0.25,
    })
    entries.set(node, { pixels, ratio })
    used += pixels
  }
  function clear() {
    for (const node of entries.keys()) remove(node)
  }
  return { update, remove, clear }
}
