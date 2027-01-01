import { test, expect } from 'vitest'
import { preferences } from '../src/features/settings/stores/settings'
import { themeName } from '../src/features/editor/themes/catalog'
import { annotationSnippet } from '../src/features/editor/languages/dbml/snippets'
import { parse } from '../src/services/parser/normalize'
import { measure, header, paths } from '../src/domain/diagram/geometry'
import { frames } from '../src/domain/diagram/annotations'
import { connectionIndex, translatedRoutes } from '../src/domain/diagram/connections'
import { defaultOptions } from '../src/domain/project/project'
import { arrange } from '../src/services/layout/arrange'
import { annotated } from './fixtures/annotated'

test('theme preferences validate presets and follow or override the application', () => {
  const p = preferences({ darkPreset: 'Graphite', lightPreset: 'invalid', tags: false })
  expect(themeName(p)).toBe('graphite')
  expect(themeName({ ...p, dark: false })).toBe('myerd-light')
  expect(themeName({ ...p, dark: false, appearance: 'Always dark' })).toBe('graphite')
  expect(themeName({ ...p, appearance: 'Always light' })).toBe('myerd-light')
  expect(p.tags).toBe(false)
})
test('qualified enums preserve distinct values and declaration locations', () => {
  const data = parse(`Enum private.status {
 ok
}
Enum public.status {
 archived
}
Table tasks {
 state private.status [not null, note: 'state']
}`)
  const field = data.tables[0]!.columns[0]!
  expect(field.enumId).toBe(JSON.stringify(['private', 'status']))
  expect(field.required).toBe(true)
  expect(field.location?.start.line).toBe(8)
  expect(field.location?.start.column).toBe(2)
})
test('DBML group snippet uses selected qualified identifiers', () => {
  const text = 'Table store.orders {\n id int\n}\nTable users {\n id int\n}'
  const ids = parse(text).tables.map((t) => t.id)
  expect(parse(text + '\n' + annotationSnippet(true, ids).text).groups[0]?.members).toEqual(ids)
})
const data = parse(annotated)
const [a, b] = data.tables.map((t) => t.id) as [string, string]
const positions = { [a]: { x: 0, y: 0 }, [b]: { x: 400, y: 0 } }
const boxes = data.tables.map((t) => measure(t, () => 1))
test('collapsed ports and group padding use displayed dimensions', () => {
  const folded = data.tables.map((t) => measure(t, () => 1, true))
  const small = frames(data.groups, folded, positions, 20)[0]!
  const large = frames(data.groups, boxes, positions, 20)[0]!
  expect(small.height).toBe(header + 62)
  expect(large.height).toBeGreaterThan(small.height)
  expect(paths(folded, positions, data.refs)[0]?.points[1]).toBe(header / 2)
})
test('a shared link moves once and retains its bends', () => {
  const delta = { x: 30, y: 40 }
  const links = paths(boxes, positions, data.refs)
  expect(connectionIndex(boxes, data.refs)([a, b], positions, true)(delta)).toHaveLength(0)
  expect(connectionIndex(boxes, data.refs)([a, b], positions)(delta)).toHaveLength(1)
  const routes = translatedRoutes(links, {}, new Set([a, b]), delta)
  expect(routes[links[0]!.id]?.[0]).toBe(links[0]!.points[0]! + 30)
})
for (const mode of ['layered', 'pipeline', 'compact', 'snowflake'] as const) {
  test(mode + ' layout preserves pins and avoids pinned tables and notes', async () => {
    const pins = [
      { ...boxes[0]!, x: 32, y: 32 },
      { id: 'card', x: 270, y: 32, width: 280, height: 100 },
    ]
    const result = await arrange(mode, {
      boxes,
      pins,
      groups: [],
      refs: data.refs,
      options: defaultOptions(),
    })
    expect(result.positions[a]).toEqual({ x: 32, y: 32 })
    expect(result.positions[b]!.x).toBeGreaterThanOrEqual(550)
    expect(result.positions.card).toBeUndefined()
  })
}
