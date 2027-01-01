import type { Point, Size } from './types'
import { union } from './navigation'
type Rect = Point & Size
type Settings = { snap: boolean; guides: boolean; snapGrid: boolean; tolerance: number }
export type Guides = Partial<Point>
export const gridStep = (scale: number) => 22 * Math.ceil(10 / (scale * 22))

function stops(start: number, length: number) {
  return [start, start + length / 2, start + length]
}
function axis(values: number[], start: number, length: number) {
  const targets = [...new Set(values)].sort((a, b) => a - b)
  const anchors = stops(start, length)
  return (distance: number, scale: number, options: Settings) => {
    let best = Infinity,
      guide: number | undefined
    if (options.snap)
      for (const origin of anchors) {
        const current = origin + distance
        let lo = 0,
          hi = targets.length
        while (lo < hi) {
          const mid = (lo + hi) >>> 1
          if (targets[mid]! < current) lo = mid + 1
          else hi = mid
        }
        for (const target of targets.slice(Math.max(0, lo - 1), lo + 1)) {
          const diff = target - current
          if (Math.abs(diff) * scale > options.tolerance || Math.abs(diff) >= Math.abs(best))
            continue
          best = diff
          guide = target
        }
      }
    if (guide !== undefined) return { distance: distance + best, guide }
    if (options.snapGrid) {
      const step = gridStep(scale)
      return { distance: Math.round((start + distance) / step) * step - start }
    }
    return { distance }
  }
}
export function snapIndex(moving: Rect[], fixed: Rect[]) {
  const rect = moving.reduce(union)
  const x = axis(
    fixed.flatMap((b) => stops(b.x, b.width)),
    rect.x,
    rect.width,
  )
  const y = axis(
    fixed.flatMap((b) => stops(b.y, b.height)),
    rect.y,
    rect.height,
  )
  return (delta: Point, scale: number, options: Settings) => {
    const dx = x(delta.x, scale, options),
      dy = y(delta.y, scale, options)
    const guides: Guides = {}
    if (options.guides) {
      if (dx.guide !== undefined) guides.x = dx.guide
      if (dy.guide !== undefined) guides.y = dy.guide
    }
    return { delta: { x: dx.distance, y: dy.distance }, guides }
  }
}
