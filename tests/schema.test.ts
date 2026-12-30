import { expect, test } from 'vitest'
import { parse } from '../src/services/parser/normalize'
import { sample } from '../src/domain/project/example'

test('the shop connects order lines to orders and products', () => {
  const graph = parse(sample)
  expect(graph.tables).toHaveLength(6)
  expect(graph.enums).toHaveLength(1)
  expect(graph.refs).toHaveLength(5)
  expect(graph.tables[2]?.columns.filter((c) => c.fk).map((c) => c.name)).toEqual([
    'order_id',
    'product_id',
  ])
})

test('an inserted table cannot displace a manually arranged neighbor', async () => {
  const { reconcile } = await import('../src/domain/diagram/geometry')
  const boxes = [
    { id: 'new', width: 200, height: 150 },
    { id: 'old', width: 200, height: 150 },
  ]
  const points = reconcile(boxes, { old: { x: 0, y: 0 }, gone: { x: 0, y: 50 } }, 40)
  expect(points.old).toEqual({ x: 0, y: 0 })
  expect(points.gone).toBeUndefined()
  expect(points.new).not.toEqual(points.old)
})

test('composite PK and FK preserve column order across namespaces and aliases', () => {
  const schema = parse(`Table store.orders as o {
    tenant int
    id int
    indexes {
      (tenant, id) [pk]
    }
  }
  Table lines {
    order_id int
    tenant_id int
  }
  Ref: lines.(tenant_id, order_id) > o.(tenant, id)`)
  expect(schema.tables[0]?.columns.every((c) => c.pk)).toBe(true)
  expect(schema.tables[1]?.columns.every((c) => c.fk)).toBe(true)
  const ends = [schema.refs[0]!.from, schema.refs[0]!.to]
  expect(ends.find((e) => e.many)?.rows).toEqual([1, 0])
  expect(ends.find((e) => !e.many)?.rows).toEqual([0, 1])
})

test('the parser rejects unresolved fields and accepts an empty schema', () => {
  expect(() => parse('Table a {\n b int [ref: > a.missing]\n}')).toThrow()
  expect(parse('').tables).toEqual([])
})

test('DBML imports agree with core on table identity and preserve source metadata', async () => {
  const { Parser } = await import('@dbml/core')
  const source = `Project Shop {
    database_type: 'PostgreSQL'
    Note: 'Example'
  }
  Table store.users {
    id int [pk, increment]
    email varchar(128) [not null, unique, note: 'Contact']
  }
  Table cart {
    owner int [ref: > store.users.id]
  }`
  const legacy = new Parser().parse(source, 'dbml')
  const result = parse(source)
  expect(result.tables.map((t) => t.id).sort()).toEqual(
    legacy.schemas.flatMap((s) => s.tables.map((t) => JSON.stringify([s.name, t.name]))).sort(),
  )
  expect(result.project).toMatchObject({ name: 'Shop', type: 'PostgreSQL', note: 'Example' })
  expect(result.tables[0]!.columns[1]).toMatchObject({
    type: 'varchar(128)',
    required: true,
    unique: true,
    note: 'Contact',
  })
  expect(result.refs).toHaveLength(1)
})
