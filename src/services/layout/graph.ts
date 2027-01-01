import type { ElkNode, ElkExtendedEdge } from 'elkjs/lib/elk.bundled'
import { portY, type Box } from '@/domain/diagram/geometry'
import type { Options, Positions } from '@/domain/diagram/types'
import type { Relation } from '@/domain/schema/types'

export function graph(boxes: Box[], refs: Relation[], opts: Options): ElkNode {
  const children: ElkNode[] = boxes.map((box) => ({
    ...box,
    ports: [],
    layoutOptions: { 'elk.portConstraints': 'FIXED_POS' },
  }))
  const nodesById = new Map(boxes.map((b) => [b.id, b]))
  const nodes = new Map(children.map((n) => [n.id, n]))
  const edges: ElkExtendedEdge[] = []
  function port(table: string, index: number, east: boolean) {
    const node = nodes.get(table)!
    const side = east ? 'EAST' : 'WEST'
    const id = table + ':' + index + side[0]
    if (!node.ports!.some((p) => p.id === id))
      node.ports!.push({
        id,
        width: 0,
        height: 0,
        x: east ? node.width : 0,
        y: portY(nodesById.get(table)!, index),
        layoutOptions: { 'elk.port.side': side },
      })
    return id
  }
  for (const ref of refs) {
    const east = opts.direction !== 'LEFT'
    ref.from.rows.forEach((r, i) => {
      edges.push({
        id: ref.id + '#' + i,
        sources: [port(ref.from.table, r, east)],
        targets: [
          port(ref.to.table, ref.to.rows[i]!, ref.from.table === ref.to.table ? east : !east),
        ],
      })
    })
  }
  const p = opts.padding
  return {
    id: 'root',
    children,
    edges,
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': opts.direction,
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.spacing.nodeNode': String(opts.spacing),
      'elk.layered.spacing.nodeNodeBetweenLayers': String(opts.gap),
      'elk.padding': `[top=${p},left=${p},bottom=${p},right=${p}]`,
    },
  }
}
export function extract(result: ElkNode) {
  const positions: Positions = {},
    routes: Record<string, number[]> = {}
  for (const node of result.children ?? []) {
    positions[node.id] = { x: node.x!, y: node.y! }
  }
  for (const edge of result.edges ?? []) {
    const s = edge.sections?.[0]
    if (s)
      routes[edge.id] = [s.startPoint, ...(s.bendPoints ?? []), s.endPoint].flatMap((p) => [
        p.x,
        p.y,
      ])
  }
  return { positions, routes }
}
