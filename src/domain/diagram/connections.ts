import type { Relation } from '../schema/types'
import type { Positions, Point } from './types'
import { paths, type Box } from './geometry'

export function connectionIndex(boxes: Box[], refs: Relation[]) {
  const byTable = new Map<string, Relation[]>()
  const nodes = new Map(boxes.map((b) => [b.id, b]))
  for (const ref of refs) {
    for (const id of new Set([ref.from.table, ref.to.table])) {
      if (!byTable.has(id)) byTable.set(id, [])
      byTable.get(id)!.push(ref)
    }
  }
  return (id: string, positions: Positions) => {
    const connected = byTable.get(id) ?? []
    const neighbors = new Set(connected.flatMap((r) => [r.from.table, r.to.table]))
    const local = Array.from(neighbors, (n) => nodes.get(n)!)
    const points = Object.fromEntries(local.map((b) => [b.id, positions[b.id]!]))
    return (point: Point) => {
      points[id] = point
      return paths(local, points, connected)
    }
  }
}
