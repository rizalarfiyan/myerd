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
  return (ids: string[], positions: Positions, boundaryOnly = false) => {
    const moved = new Set(ids)
    const connected = [...new Set(ids.flatMap((id) => byTable.get(id) ?? []))]
    const links = boundaryOnly
      ? connected.filter((r) => !moved.has(r.from.table) || !moved.has(r.to.table))
      : connected
    const neighbors = new Set(links.flatMap((r) => [r.from.table, r.to.table]))
    const local = Array.from(neighbors, (n) => nodes.get(n)!)
    const points = Object.fromEntries(local.map((b) => [b.id, positions[b.id]!]))
    return (point: Point) => {
      for (const id of neighbors) {
        const start = positions[id]
        if (start && moved.has(id)) points[id] = { x: start.x + point.x, y: start.y + point.y }
      }
      return paths(local, points, links)
    }
  }
}

// Internal links keep their bends when both endpoints move by the same delta.
export function translatedRoutes(
  lines: ReturnType<typeof paths>,
  routes: Record<string, number[]>,
  moved: Set<string>,
  delta: Point,
) {
  const next = { ...routes }
  for (const { id, ref, points } of lines) {
    const from = moved.has(ref.from.table),
      to = moved.has(ref.to.table)
    if (from && to) next[id] = points.map((v, i) => v + (i % 2 ? delta.y : delta.x))
    else if (from || to) delete next[id]
  }
  return next
}
