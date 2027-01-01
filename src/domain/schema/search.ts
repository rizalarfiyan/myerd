import type { Schema, Table } from './types'
export type Grouping = 'Schema' | 'Table group'
export type Scope = 'All' | 'Tables' | 'Columns'
type Section = { id: string; name: string; color?: string; tables: Table[] }
export type SearchRow = {
  key: string
  kind: 'group' | 'table' | 'column'
  label: string
  ids: string[]
  color?: string
  column?: string
  expanded?: boolean
  match: boolean
}
export function sections(schema: Schema, grouping: Grouping): Section[] {
  const grouped = new Map<string, Section>()
  if (grouping === 'Schema') {
    for (const table of schema.tables) {
      const id = 'schema:' + table.schema
      if (!grouped.has(id)) grouped.set(id, { id, name: table.schema, tables: [] })
      grouped.get(id)!.tables.push(table)
    }
    return [...grouped.values()]
  }
  const index = new Map(schema.tables.map((t) => [t.id, t]))
  const assigned = new Set<string>()
  for (const group of schema.groups) {
    const tables = group.members.flatMap((id) => index.get(id) ?? [])
    for (const table of tables) assigned.add(table.id)
    grouped.set(group.id, { ...group, tables })
  }
  return [
    ...grouped.values(),
    { id: 'other', name: 'Ungrouped', tables: schema.tables.filter((t) => !assigned.has(t.id)) },
  ]
}

export function searchRows(
  groups: Section[],
  query: string,
  scope: Scope,
  toggled: Set<string>,
): SearchRow[] {
  const term = query.trim().toLowerCase()
  const matches = (s: string) => s.toLowerCase().includes(term)
  const result: SearchRow[] = []
  for (const group of groups) {
    const rows: SearchRow[] = []
    for (const table of group.tables) {
      const match = scope !== 'Columns' && matches(table.name)
      const columns = table.columns.filter((c) => matches(c.name))
      if (!match && (scope === 'Tables' || !columns.length)) continue
      const key = JSON.stringify([group.id, table.id])
      const ids = [table.id]
      const open = (scope === 'Columns' || !!term) !== toggled.has(key)
      const expandable = scope !== 'Tables' && columns.length > 0
      rows.push({
        key,
        ids,
        label: table.name,
        kind: 'table',
        match,
        expanded: expandable ? open : undefined,
      })
      if (open && expandable)
        for (const column of columns) {
          rows.push({
            key: key + column.id,
            ids,
            column: column.id,
            kind: 'column',
            label: column.name,
            match: true,
          })
        }
    }
    if (!rows.length) continue
    const expanded = !toggled.has(group.id)
    result.push({
      key: group.id,
      kind: 'group',
      label: group.name,
      color: group.color,
      ids: group.tables.map((t) => t.id),
      expanded,
      match: false,
    })
    if (expanded) result.push(...rows)
  }
  return result
}
