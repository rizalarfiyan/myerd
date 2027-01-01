import { expect, test } from 'vitest'
import { arrangements, type LayoutInput } from '../src/domain/diagram/arrange'
import { parse } from '../src/services/parser/normalize'
import { defaultOptions } from '../src/domain/project/project'
import { measure } from '../src/domain/diagram/geometry'
import { constrain, visibleRect, union, wheelDelta } from '../src/domain/diagram/navigation'

const schema = parse(`Table customers {
 id int [pk]
}
Table orders {
 id int [pk]
 customer int [ref: > customers.id]
}
Table item {
 id int [pk]
 order_id int [ref: > orders.id]
}
Table payment {
 id int [pk]
 order_id int [ref: > orders.id]
}
TableGroup sales {
 item
 payment
}`)
const input: LayoutInput = {
  boxes: schema.tables.map((t) => measure(t, (s) => s.length * 7)),
  refs: schema.refs,
  groups: schema.groups.map((g) => g.members),
  options: defaultOptions(),
}
const [customer, orders, item, payment] = input.boxes.map((b) => b.id) as [
  string,
  string,
  string,
  string,
]
test('pipeline follows parent tables and stacks a DBML group in one stage', () => {
  const p = arrangements.pipeline(input)
  expect(input.groups).toEqual([[item, payment]])
  expect(p[customer]!.x).toBeLessThan(p[orders]!.x)
  expect(p[orders]!.x).toBeLessThan(p[item]!.x)
  expect(p[item]!.x).toBe(p[payment]!.x)
  expect(p[item]!.y).toBeLessThan(p[payment]!.y)
})
test('snowflake centers the busiest table', () => {
  const positions = arrangements.snowflake(input)
  const centers = input.boxes.map((b) => ({
    x: positions[b.id]!.x + b.width / 2,
    y: positions[b.id]!.y + b.height / 2,
  }))
  const hub = centers[1]!
  for (const axis of ['x', 'y'] as const)
    expect(centers.reduce((sum, c) => sum + c[axis], 0) / 4).toBeCloseTo(hub[axis])
})
for (const [mode, arrange] of Object.entries(arrangements))
  test(mode + ' is deterministic and non-overlapping for cycles and disconnected tables', () => {
    const boxes = Array.from({ length: 40 }, (_, i) => ({
      id: String(i),
      width: 180 + i * 3,
      height: 100 + (i % 5) * 90,
    }))
    const refs = ['0', '1'].map((id, i) => ({
      id,
      from: { table: id, many: false, rows: [0] },
      to: { table: String(1 - i), many: true, rows: [0] },
    }))
    const data = { ...input, boxes, refs, groups: [] }
    const positions = arrange(data)
    expect(positions).toEqual(arrange(data))
    for (const [i, a] of boxes.entries())
      for (const b of boxes.slice(i + 1)) {
        const p = positions[a.id]!,
          q = positions[b.id]!
        expect(
          p.x + a.width <= q.x ||
            q.x + b.width <= p.x ||
            p.y + a.height <= q.y ||
            q.y + b.height <= p.y,
        ).toBe(true)
      }
  })
test('wheel units, bounds and minimap projection support negative world coordinates', () => {
  const size = { width: 500, height: 400 }
  expect(wheelDelta({ deltaX: 0, deltaY: 2, shiftKey: true, deltaMode: 1 }, size)).toEqual({
    x: 32,
    y: 0,
  })
  const extent = { x: -50, y: 0, width: 300, height: 200 }
  const view = constrain({ x: 1e6, y: -1e6, scale: 5 }, size, extent)
  expect(view).toEqual({ x: 602, y: -552, scale: 3 })
  expect(union(visibleRect({ x: 200, y: 100, scale: 2 }, size), extent)).toEqual({
    x: -100,
    y: -50,
    width: 350,
    height: 250,
  })
})
