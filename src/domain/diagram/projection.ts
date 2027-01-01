import type { End, Relation, Schema } from '../schema/types'
import type { Positions } from './types'
import type { Frame } from './annotations'

export type DetailLevel = 'name' | 'keys' | 'all'

// Keep source column identities for navigation while mapping ports to displayed rows.
export function projectDetails(
  schema: Schema,
  level: DetailLevel,
  overrides: Record<string, DetailLevel>,
  collapsed: string[],
) {
  const folded = new Set(collapsed)
  if (level === 'all' && !Object.keys(overrides).length)
    return { tables: schema.tables, refs: schema.refs, folded }
  const endpoints = new Map<string, Set<number>>()
  for (const ref of schema.refs)
    for (const end of [ref.from, ref.to]) {
      if (!endpoints.has(end.table)) endpoints.set(end.table, new Set())
      for (const row of end.rows) endpoints.get(end.table)!.add(row)
    }
  const indices = new Map<string, Map<number, number>>()
  const tables = schema.tables.map((table) => {
    const mode = overrides[table.id] ?? level
    if (mode === 'name') folded.add(table.id)
    if (mode !== 'keys') return table
    const rows = new Map<number, number>()
    const columns = table.columns.filter((c, i) => {
      if (!c.pk && !c.fk && !endpoints.get(table.id)?.has(i)) return false
      rows.set(i, rows.size)
      return true
    })
    if (!columns.length) folded.add(table.id)
    indices.set(table.id, rows)
    return { ...table, columns }
  })
  function port(end: End) {
    const rows = indices.get(end.table)
    if (!rows) return end
    return { ...end, rows: end.rows.map((i) => rows.get(i)!) }
  }
  const refs = schema.refs.map((r) => ({ ...r, from: port(r.from), to: port(r.to) }))
  return { tables, refs, folded }
}

export function projectGroups(groups: Frame[], refs: Relation[]) {
  const owners = new Map<string, string>()
  for (const g of groups) {
    if (!g.collapsed) continue
    for (const id of g.group.members) owners.set(id, g.id)
  }
  if (!owners.size) return { owners, links: refs }
  function proxy(end: End) {
    const table = owners.get(end.table)
    return table ? { ...end, table, rows: end.rows.map(() => 0) } : end
  }
  const links = refs.flatMap((r) => {
    const from = proxy(r.from),
      to = proxy(r.to)
    if (from.table === to.table && owners.has(r.from.table)) return []
    return [{ ...r, from, to }]
  })
  return { owners, links }
}

// Layout workers see a single box per folded group. Only member positions are durable.
export function applyLayout(positions: Positions, result: Positions, groups: Frame[]) {
  const next = { ...positions, ...result }
  for (const g of groups) {
    const target = result[g.id]
    if (!g.collapsed || !target) continue
    delete next[g.id]
    for (const id of g.group.members) {
      const p = positions[id]
      if (p) next[id] = { x: p.x + (target.x - g.x), y: p.y + (target.y - g.y) }
    }
  }
  return next
}
