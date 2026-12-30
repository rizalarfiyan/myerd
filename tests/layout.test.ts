import { expect, test } from 'vitest'
import ELK from 'elkjs/lib/elk.bundled'
import { extract, graph } from '../src/services/layout/graph'
import { sample } from '../src/domain/project/example'
import { parse } from '../src/services/parser/normalize'
import { anchor, measure, zoom, paths } from '../src/domain/diagram/geometry'
import { project } from '../src/domain/project/project'

test('auto layout uses actual row anchors for the shop', async () => {
  const schema = parse(sample)
  const boxes = schema.tables.map((t) => measure(t, (s) => s.length * 7))
  const elk = new ELK()
  const result = extract(await elk.layout(graph(boxes, schema.refs, project('test').options)))
  const lines = paths(boxes, result.positions, schema.refs, result.routes)
  expect(Object.keys(result.positions)).toHaveLength(6)
  expect(Object.keys(result.routes)).toHaveLength(5)
  for (const path of lines) {
    expect(path.points[1]).toBe(
      result.positions[path.ref.from.table]!.y + anchor(path.ref.from.rows[0]!),
    )
    expect(path.points.at(-1)).toBe(
      result.positions[path.ref.to.table]!.y + anchor(path.ref.to.rows[0]!),
    )
  }
})
test('changing the scale keeps the point under the cursor fixed', () => {
  expect(zoom({ x: 10, y: 20, scale: 2 }, { x: 110, y: 80 }, 3)).toEqual({
    x: -40,
    y: -10,
    scale: 3,
  })
})

test('a moved column invalidates its cached worker path without disturbing other routes', () => {
  const schema = parse(sample)
  const boxes = schema.tables.map((t) => measure(t, (s) => s.length * 7))
  const positions = Object.fromEntries(boxes.map((b, i) => [b.id, { x: i * 300, y: 0 }]))
  const previous = paths(boxes, positions, schema.refs)
  const routes = Object.fromEntries(previous.map((p) => [p.id, p.points]))
  const first = previous[0]!
  positions[first.ref.from.table]!.y = 120
  const moved = paths(boxes, positions, schema.refs, routes)
  expect(moved[0]?.points[1]).toBe(first.points[1]! + 120)
  const other = previous.find(
    (p) => p.ref.from.table !== first.ref.from.table && p.ref.to.table !== first.ref.from.table,
  )!
  expect(moved.find((p) => p.id === other.id)?.points).toEqual(other.points)
})
