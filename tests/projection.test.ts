import { expect, test } from 'vitest'
import { parse } from '../src/services/parser/normalize'
import { projectDetails, projectGroups, applyLayout } from '../src/domain/diagram/projection'
import { gridStep, snapIndex } from '../src/domain/diagram/snapping'
import { annotated } from './fixtures/annotated'

test('keys project both composite endpoints onto displayed rows and retain the source model', () => {
  const schema = parse(`Table a {
    title text
    a1 int
    a2 int
    code int [unique]
  }
  Table b {
    id int [pk]
    a1 int
    name text
    a2 int
  }
  Ref: b.(a1,a2) > a.(a1,a2)`)
  const result = projectDetails(schema, 'keys', {}, [])
  expect(result.tables.map((t) => t.columns.map((c) => c.name))).toEqual([
    ['a1', 'a2'],
    ['id', 'a1', 'a2'],
  ])
  const { from, to } = result.refs[0]!
  expect([from, to].find((e) => e.table === schema.tables[0]!.id)?.rows).toEqual([0, 1])
  expect([from, to].find((e) => e.table === schema.tables[1]!.id)?.rows).toEqual([1, 2])
  const id = schema.tables[0]!.id
  const partial = projectDetails(schema, 'name', { [id]: 'all' }, [])
  expect(partial.tables[0]!.columns).toHaveLength(4)
  expect(partial.folded.has(id)).toBe(false)
  expect(partial.folded.has(schema.tables[1]!.id)).toBe(true)
})

test('folded cards route external refs and move members by the same offset on layout', () => {
  const schema = parse(annotated + '\nTable other {\n user_id int [ref: > users.id]\n}')
  const group = schema.groups[0]!
  const frame = {
    group,
    id: group.id,
    x: 10,
    y: 30,
    width: 252,
    height: 64,
    collapsed: true,
    color: '#abcdef',
  }
  const a = group.members[0]!,
    b = group.members[1]!
  const positions = { [a]: { x: 25, y: 68 }, [b]: { x: 300, y: 80 } }
  const scene = projectGroups([frame], schema.refs)
  expect(scene.links).toHaveLength(1)
  const ref = scene.links[0]!
  expect([ref.from.table, ref.to.table]).toContain(group.id)
  expect(applyLayout(positions, { [group.id]: { x: 50, y: 20 } }, [frame])).toEqual({
    [a]: { x: 65, y: 58 },
    [b]: { x: 340, y: 70 },
  })
})
const options = { snap: true, guides: true, snapGrid: false, tolerance: 5 }
test('nearest edges and centers snap independently with a constant screen tolerance', () => {
  const box = { x: 0, y: 0, width: 100, height: 60 }
  const snap = snapIndex([box], [{ ...box, x: 200, y: 100 }])
  expect(snap({ x: 104, y: 72 }, 1, options)).toEqual({
    delta: { x: 100, y: 70 },
    guides: { x: 200, y: 100 },
  })
  expect(snap({ x: 104, y: 72 }, 2, options)).toEqual({
    delta: { x: 104, y: 70 },
    guides: { y: 100 },
  })
  expect(snap({ x: 109, y: 80 }, 0.5, options).delta.x).toBe(100)
})
test('multi-selection uses union bounds, prefers objects and aligns the grid at low zoom', () => {
  const box = { x: 0, y: 0, width: 100, height: 60 }
  const snap = snapIndex([box, { ...box, x: 150 }], [{ ...box, x: 300, y: 100 }])
  const grid = { ...options, snapGrid: true }
  expect(snap({ x: 51, y: 18 }, 1, grid).delta).toEqual({ x: 50, y: 22 })
  expect(snap({ x: 51, y: 18 }, 1, { ...grid, snap: false }).delta.x).toBe(44)
  expect(gridStep(0.2) * 0.2).toBeGreaterThanOrEqual(10)
  expect(snap({ x: 51, y: 18 }, 1, { ...grid, guides: false }).guides).toEqual({})
})
