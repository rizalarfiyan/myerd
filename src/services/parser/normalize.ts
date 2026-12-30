import { Parser } from '@dbml/core'
import type { Schema, Diagnostic } from '@/domain/schema/types'

export const key = (schema: string, name: string) => JSON.stringify([schema, name])

export function parse(source: string): Schema {
  const db = new Parser().parse(source, 'dbml')
  const raw = db.schemas.flatMap((s) => s.tables)
  const tables = raw.map((t) => {
    const indexes = t.indexes.map((idx) => ({
      ...idx.export(),
      pk: !!idx.pk,
      unique: !!idx.unique,
    }))
    return {
      id: key(t.schema.name, t.name),
      name: t.schema.name === 'public' ? t.name : t.schema.name + '.' + t.name,
      alias: t.alias,
      note: t.note,
      location: t.token,
      indexes,
      columns: t.fields.map((f) => ({
        id: JSON.stringify([t.schema.name, t.name, f.name]),
        name: f.name,
        type: String(f.type.type_name),
        location: f.token,
        pk: !!f.pk || indexes.some((idx) => idx.pk && idx.columns.some((c) => c.value === f.name)),
        fk: false,
        required: f.not_null,
        unique: !!f.unique,
        increment: !!f.increment,
        defaultValue: f.dbdefault,
        note: f.note,
      })),
    }
  })
  const refs = db.schemas
    .flatMap((s) => s.refs)
    .map((ref) => {
      const ends = ref.endpoints.map((ep, index) => {
        const table = tables[raw.indexOf(ep.fields[0]!.table)]!
        const rows = ep.fields.map((f) => f.table.fields.indexOf(f))
        const many = ep.relation === '*'
        const otherMany = ref.endpoints[1 - index]?.relation === '*'
        if (!otherMany && (many || index === 1)) for (const r of rows) table.columns[r]!.fk = true
        return { table: table.id, rows, many }
      })
      const [from, to] = ends
      if (!from || !to || from.rows.length !== to.rows.length)
        throw new Error('Reference columns must match in number')
      const id = JSON.stringify([
        ref.name,
        ...ref.endpoints.map((e, i) => [ends[i]!.table, e.fieldNames, e.relation]),
      ])
      return {
        id,
        from,
        to,
        name: ref.name,
        location: ref.token,
        onUpdate: ref.onUpdate,
        onDelete: ref.onDelete,
      }
    })
  return {
    tables,
    refs,
    enums: db.schemas.flatMap((s) =>
      s.enums.map((e) => ({
        schema: s.name,
        name: e.name,
        values: e.values.map((v) => v.export()),
      })),
    ),
    project: { name: db.name, note: db.note, type: db.databaseType },
    warning:
      db.schemas.some((s) => s.tableGroups.length) || /^TablePartial\b/im.test(source)
        ? 'Groups and partials are retained in source only'
        : undefined,
  }
}

export function diagnostic(e: unknown): Diagnostic {
  const d = (
    e as { diags?: { message: string; location?: { start?: { line: number; column: number } } }[] }
  ).diags?.[0]
  return {
    message:
      d?.message || (e instanceof Error && e.message) || 'Check your DBML syntax and references',
    line: d?.location?.start?.line ?? 1,
    column: d?.location?.start?.column ?? 1,
  }
}
