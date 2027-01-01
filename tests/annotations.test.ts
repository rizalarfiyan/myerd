import { expect, test } from 'vitest'
import { parse } from '../src/services/parser/normalize'
import { connectionIndex } from '../src/domain/diagram/connections'
import { frames, measureNote, placeNotes } from '../src/domain/diagram/annotations'
import { measure, paths, reconcile } from '../src/domain/diagram/geometry'
import { sections, searchRows } from '../src/domain/schema/search'
import { annotated } from './fixtures/annotated'

const schema = parse(annotated)
const boxes = schema.tables.map((t) => measure(t, (s) => s.length * 7))
const positions = reconcile(boxes, {}, 80)

test('DBML annotations survive normalization, including aliases and multiline notes', () => {
  expect(schema.tables[0]).toMatchObject({ headerColor: '#d35400', alias: 'U' })
  expect(schema.tables[0]?.columns[0]?.note).toBe('Unique user number')
  expect(schema.refs[0]?.color).toBe('#aabbcc')
  expect(schema.groups[0]).toMatchObject({
    color: '#1E69FD',
    name: 'User Wishlist System',
    members: boxes.map((b) => b.id),
  })
  expect(schema.groups[0]?.note).toContain('user wishlist functionality')
  expect(schema.notes[0]).toMatchObject({
    name: 'todoNote',
    text: 'TODO 1: add rating\nTODO 2: add price',
  })
})
test('frames shrink to visible members, disappearing when all are hidden', () => {
  const visible = boxes.slice(0, 1)
  const frame = frames(schema.groups, visible, positions)[0]!
  expect(frame.width).toBe(visible[0]!.width + 32)
  expect(frame.height).toBeLessThan(frames(schema.groups, boxes, positions)[0]!.height)
  expect(frames(schema.groups, [], positions)).toEqual([])
})
test('sticky positions survive edits and long words wrap within the card', () => {
  const original = schema.notes[0]!
  const card = measureNote(original, (s) => s.length * 7)
  expect(card.lines).toHaveLength(2)
  const old = placeNotes([card], {}, { x: 0, y: 0, width: 300 })
  const changed = measureNote({ ...original, text: 'x'.repeat(100) }, (s) => s.length * 7)
  expect(changed.lines.every((l) => l.length * 7 <= 248)).toBe(true)
  expect(placeNotes([changed], old, { x: 0, y: 0, width: 900 })).toEqual(old)
  expect(placeNotes([], old, { x: 0, y: 0, width: 900 })).toEqual({})
})
test('search supports groups, schemas, column matches, and ungrouped tables', () => {
  const data = parse(annotated + '\nTable store.items {\n id int\n}')
  expect(sections(data, 'Schema').map((g) => g.name)).toEqual(['public', 'store'])
  const groups = sections(data, 'Table group')
  expect(groups.map((g) => g.name)).toEqual(['User Wishlist System', 'Ungrouped'])
  expect(searchRows(groups, 'FULL', 'Columns', new Set()).map((r) => r.label)).toEqual([
    'User Wishlist System',
    'users',
    'full_name',
  ])
  expect(searchRows(groups, 'FULL', 'Tables', new Set())).toEqual([])
  expect(searchRows(groups, 'items', 'All', new Set()).at(-1)?.label).toBe('store.items')
})
test('drag routing includes self, parallel and composite links only once and skips unrelated links', () => {
  const graph = parse(`Table a {
    id int
    tenant int
    parent int [ref: > a.id]
  }
  Table b {
    a_id int [ref: > a.id]
    other int
    tenant int
  }
  Ref: b.(other,tenant) > a.(id,tenant)
  Table c {
    id int [ref: > b.a_id]
  }`)
  const nodes = graph.tables.map((t) => measure(t, () => 0))
  const id = nodes[0]!.id
  const points = reconcile(nodes, {}, 80)
  const move = connectionIndex(nodes, graph.refs)([id], points)
  const point = { x: 88, y: 100 }
  const all = paths(nodes, { ...points, [id]: point }, graph.refs)
  expect(move(point)).toEqual(all.filter((p) => p.ref.from.table === id || p.ref.to.table === id))
  expect(move(point)).toHaveLength(4)
  expect(points[id]).toEqual({ x: 0, y: 0 })
})
