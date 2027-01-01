import type { Box } from './geometry'
import type { Options, Positions } from './types'
import type { Relation } from '../schema/types'

export type Arrangement = 'layered' | 'pipeline' | 'snowflake' | 'compact'
export interface LayoutInput {
  pins?: import('./pinning').Obstacle[]
  boxes: Box[]
  refs: Relation[]
  groups: string[][]
  options: Options
}

function compact({ boxes, options: { spacing, padding } }: LayoutInput) {
  const positions: Positions = {}
  const area = boxes.reduce((sum, b) => sum + (b.width + spacing) * (b.height + spacing), 0)
  const limit = Math.sqrt(area * 1.45)
  let x = padding,
    y = padding,
    height = 0
  for (const box of [...boxes].sort((a, b) => b.height - a.height)) {
    if (x > padding && x + box.width > limit + padding) {
      y += height + spacing
      x = padding
      height = 0
    }
    positions[box.id] = { x, y }
    height = Math.max(height, box.height)
    x += box.width + spacing
  }
  return positions
}

function snowflake({ boxes, refs, options: { spacing, padding } }: LayoutInput) {
  const positions: Positions = {}
  const degree = new Map<string, number>()
  for (const { from, to } of refs) {
    if (from.table === to.table) continue
    for (const { table } of [from, to]) degree.set(table, (degree.get(table) ?? 0) + 1)
  }
  const ranked = [...boxes].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0))
  // A full diagonal between centers keeps even the widest pair apart.
  const step = spacing + Math.max(0, ...boxes.map((b) => Math.hypot(b.width, b.height)))
  let index = 0
  for (let ring = 0; index < ranked.length; ring++) {
    const count = Math.min(ranked.length - index, Math.max(1, 6 * ring))
    for (let i = 0; i < count; i++) {
      const b = ranked[index++]!
      const angle = (i * 2 * Math.PI) / count
      positions[b.id] = {
        x: ring * step * Math.cos(angle) - b.width / 2,
        y: ring * step * Math.sin(angle) - b.height / 2,
      }
    }
  }
  const points = Object.values(positions)
  const dx = padding - Math.min(...points.map((p) => p.x)),
    dy = padding - Math.min(...points.map((p) => p.y))
  for (const p of points) {
    p.x += dx
    p.y += dy
  }
  return positions
}

function pipeline({ boxes, refs, groups, options: { gap, spacing, padding } }: LayoutInput) {
  const positions: Positions = {}
  const groupFor = new Map<string, string>()
  groups.forEach((members, i) => members.forEach((id) => groupFor.set(id, 'group:' + i)))
  const stage = (id: string) => groupFor.get(id) ?? id
  const members = new Map<string, Box[]>()
  const dependencies = new Map<string, Set<string>>()
  for (const b of boxes) {
    const id = stage(b.id)
    if (!members.has(id)) members.set(id, [])
    members.get(id)!.push(b)
    dependencies.set(id, new Set())
  }
  for (const { from, to } of refs) {
    const reverse = from.many && !to.many
    const parent = stage(reverse ? to.table : from.table)
    const child = stage(reverse ? from.table : to.table)
    if (parent !== child) dependencies.get(child)?.add(parent)
  }
  let x = padding
  while (dependencies.size) {
    const ids = [...dependencies.keys()]
    const ready = ids.filter((id) => !dependencies.get(id)!.size)
    // Cyclic references have no root. Break a tie in source order.
    if (!ready.length) ready.push(ids[0]!)
    let y = padding,
      width = 0
    // Ungrouped roots share one stage. Each explicit DBML group owns a column.
    ready.sort((a, b) => Number(a.startsWith('group:')) - Number(b.startsWith('group:')))
    for (const id of ready) {
      if (id.startsWith('group:')) {
        if (y > padding) x += width + gap
        y = padding
        width = 0
      }
      for (const b of members.get(id)!) {
        positions[b.id] = { x, y }
        width = Math.max(width, b.width)
        y += b.height + spacing
      }
      dependencies.delete(id)
      for (const parents of dependencies.values()) parents.delete(id)
    }
    x += width + gap
  }
  return positions
}
export const arrangements = { pipeline, snowflake, compact }
