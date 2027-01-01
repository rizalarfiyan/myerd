import type { DetailLevel } from '../diagram/projection'
import { origin, type Options, type Positions } from '../diagram/types'
export function defaultOptions(): Options {
  return { direction: 'RIGHT', spacing: 56, gap: 90, padding: 32 }
}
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
    options: defaultOptions(),
    version: 1,
  }
}
export type Project = ReturnType<typeof project> & {
  detailLevel?: DetailLevel
  tableDetailOverrides?: Record<string, DetailLevel>
  collapsedGroupIds?: string[]
  collapsed?: string[]
  pinned?: string[]
  showNotes?: boolean
  showGroups?: boolean
  hidden?: string[]
  notePositions?: Positions
}
