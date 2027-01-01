import type { Box } from './geometry'
import type { Positions } from './types'
export interface Obstacle extends Box {
  x: number
  y: number
}
// Preserve the relative arrangement by translating the movable diagram as a unit.
export function avoidPins(boxes: Box[], positions: Positions, pins: Obstacle[], spacing: number) {
  let dx = 0
  const intervals: { start: number; end: number }[] = []
  for (const box of boxes) {
    const p = positions[box.id]!
    for (const pin of pins) {
      if (p.y + box.height + spacing <= pin.y || pin.y + pin.height + spacing <= p.y) continue
      intervals.push({
        start: pin.x - spacing - box.width - p.x,
        end: pin.x + pin.width + spacing - p.x,
      })
    }
  }
  intervals.sort((a, b) => a.start - b.start)
  for (const { start, end } of intervals) {
    if (start >= dx) break
    dx = Math.max(dx, end)
  }
  const result: Positions = {}
  for (const pin of pins) result[pin.id] = { x: pin.x, y: pin.y }
  for (const box of boxes) {
    const p = positions[box.id]!
    result[box.id] = { x: p.x + dx, y: p.y }
  }
  return result
}
