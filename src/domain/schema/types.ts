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
  location?: Location
  onUpdate?: string
  onDelete?: string
  id: string
  name?: string
  from: End
  to: End
}
export type Schema = {
  groups?: string[][]
  tables: Table[]
  refs: Relation[]
  enums: { schema: string; name: string; values: { name: string; note?: string }[] }[]
  project?: { name?: string; note?: string; type?: string }
  warning?: string
}
export type Diagnostic = { message: string; line: number; column: number }
export const empty = (): Schema => ({ tables: [], refs: [], enums: [] })
