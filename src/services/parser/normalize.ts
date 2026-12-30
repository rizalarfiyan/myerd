import {
  Compiler,
  DEFAULT_ENTRY,
  MemoryProjectLayout,
  isEndpointManySide,
  type Ref,
  type Table as DbmlTable,
} from '@dbml/parse'
import type { Schema, Table, Diagnostic, Relation } from '@/domain/schema/types'

export const key = (schema: string | null, name: string) =>
  JSON.stringify([schema ?? 'public', name])

function table(t: DbmlTable): Table {
  const id = key(t.schemaName, t.name)
  const indexes = t.indexes.map((idx) => ({ ...idx, pk: !!idx.pk, unique: !!idx.unique }))
  const primary = new Set(indexes.filter((i) => i.pk).flatMap((i) => i.columns.map((c) => c.value)))
  return {
    id,
    name: t.schemaName && t.schemaName !== 'public' ? t.schemaName + '.' + t.name : t.name,
    alias: t.alias ?? undefined,
    note: t.note?.value,
    location: t.token,
    indexes,
    columns: t.fields.map((f) => ({
      id: JSON.stringify([t.schemaName ?? 'public', t.name, f.name]),
      name: f.name,
      type: f.type.type_name,
      location: f.token,
      pk: !!f.pk || primary.has(f.name),
      fk: false,
      required: f.not_null,
      unique: !!f.unique,
      increment: !!f.increment,
      defaultValue: f.dbdefault,
      note: f.note?.value,
    })),
  }
}

function relation(ref: Ref, tables: Map<string, Table>): Relation {
  function endpoint(index: 0 | 1) {
    const ep = ref.endpoints[index]
    const t = tables.get(key(ep.schemaName, ep.tableName))
    if (!t) throw new Error('Unknown table ' + ep.tableName)
    const rows = ep.fieldNames.map((field) => t.columns.findIndex((c) => c.name === field))
    if (rows.includes(-1)) throw new Error('Unknown column in ' + t.name)
    const many = isEndpointManySide(ep.relation)
    if (!isEndpointManySide(ref.endpoints[1 - index]!.relation) && (many || index === 1))
      for (const row of rows) t.columns[row]!.fk = true
    return { table: t.id, rows, many }
  }
  const from = endpoint(0),
    to = endpoint(1)
  if (from.rows.length !== to.rows.length) throw new Error('Reference columns must match in number')
  const id = JSON.stringify([
    ref.name,
    ...ref.endpoints.map((e) => [key(e.schemaName, e.tableName), e.fieldNames, e.relation]),
  ])
  return {
    id,
    from,
    to,
    name: ref.name ?? undefined,
    location: ref.token,
    onUpdate: ref.onUpdate,
    onDelete: ref.onDelete,
  }
}

class ParseError extends Error {
  constructor(
    message: string,
    readonly line: number,
    readonly column: number,
  ) {
    super(message)
  }
}

export function parse(source: string): Schema {
  const layout = new MemoryProjectLayout()
  layout.setSource(DEFAULT_ENTRY, source)
  const report = new Compiler(layout).interpretFile(DEFAULT_ENTRY)
  const error = report.getErrors()[0]
  if (error) {
    const lines = source.slice(0, error.start).split(/\r\n?|\n/)
    throw new ParseError(error.diagnostic, lines.length, lines.at(-1)!.length + 1)
  }
  const db = report.getValue()
  if (!db) throw new Error('Cannot interpret this DBML file')
  const tables = db.tables.map(table)
  const byId = new Map(tables.map((t) => [t.id, t]))
  return {
    tables,
    refs: db.refs.map((r) => relation(r, byId)),
    groups: db.tableGroups.map((g) => g.tables.map((t) => key(t.schemaName, t.name))),
    enums: db.enums.map((e) => ({
      schema: e.schemaName ?? 'public',
      name: e.name,
      values: e.values.map((v) => ({ name: v.name, note: v.note?.value })),
    })),
    project: {
      name: db.project?.name ?? undefined,
      note: db.project?.note?.value,
      type: (db.project as { database_type?: string } | undefined)?.database_type,
    },
    warning: report.getWarnings()[0]?.diagnostic,
  }
}

export function diagnostic(e: unknown): Diagnostic {
  if (e instanceof ParseError) return { message: e.message, line: e.line, column: e.column }
  return {
    message: e instanceof Error ? e.message : 'Check your DBML syntax and references',
    line: 1,
    column: 1,
  }
}
