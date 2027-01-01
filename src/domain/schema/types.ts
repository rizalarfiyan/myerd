type Location = {
  start: { line: number; column: number }
  end: { line: number; column: number }
}
type Index = {
  pk: boolean
  unique: boolean
  name?: string
  columns: { type: string; value: string }[]
}
export type Column = {
  enumId?: string
  id: string
  location?: Location
  name: string
  type: string
  pk: boolean
  fk: boolean
  unique: boolean
  increment: boolean
  required?: boolean
  defaultValue?: unknown
  note?: string
}
export type Table = {
  schema: string
  headerColor?: string
  location?: Location
  id: string
  name: string
  alias?: string
  columns: Column[]
  indexes: Index[]
  note?: string
}
export type End = { table: string; rows: number[]; many: boolean }
export type Relation = {
  color?: string
  location?: Location
  onUpdate?: string
  onDelete?: string
  id: string
  name?: string
  from: End
  to: End
}
export type TableGroup = {
  id: string
  name: string
  color?: string
  members: string[]
  note?: string
}
export type StickyNote = { id: string; name: string; text: string; color?: string }
export type Schema = {
  groups: TableGroup[]
  notes: StickyNote[]
  tables: Table[]
  refs: Relation[]
  enums: { schema: string; name: string; values: { name: string; note?: string }[] }[]
  project?: { name?: string; note?: string; type?: string }
  warning?: string
}
export type Diagnostic = { message: string; line: number; column: number }
export const empty = (): Schema => ({ groups: [], notes: [], tables: [], refs: [], enums: [] })
