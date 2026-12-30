export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
export type View = Point & { scale: number }
export type Positions = Record<string, Point>
export type Options = {
  direction: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP'
  spacing: number
  gap: number
  padding: number
}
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
  tables: Table[]
  refs: Relation[]
  enums: { schema: string; name: string; values: { name: string; note?: string }[] }[]
  project?: { name?: string; note?: string; type?: string }
  warning?: string
}
export type Diagnostic = { message: string; line: number; column: number }
export const empty = (): Schema => ({ tables: [], refs: [], enums: [] })
export const origin = (): View => ({ x: 0, y: 0, scale: 1 })
export function project(name: string, source = '') {
  return {
    id: crypto.randomUUID() as string,
    name,
    source,
    valid: '',
    updated: Date.now(),
    created: Date.now(),
    positions: {} as Positions,
    view: origin(),
    grid: true,
    mini: true,
    labels: true,
    colors: {} as Record<string, number>,
    options: { direction: 'RIGHT', spacing: 56, gap: 90, padding: 32 } as Options,
    version: 1,
  }
}
export type Project = ReturnType<typeof project>
