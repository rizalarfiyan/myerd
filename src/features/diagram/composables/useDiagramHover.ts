import { onScopeDispose, shallowRef, watch } from 'vue'
import { anchor, row, type Box } from '@/domain/diagram/geometry'
import type { Point } from '@/domain/diagram/types'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'

export type HoverNote = { id: string; title: string; text: string; x: number; y: number }
export function useDiagramHover() {
  const diagram = useDiagramStore(),
    viewport = useViewportStore()
  const note = shallowRef<HoverNote>()
  let timer: number,
    pending = ''
  function clear() {
    clearTimeout(timer)
    pending = ''
    note.value = undefined
  }
  function lookup(p: Point, box?: Box) {
    if (box) {
      const table = diagram.tables.find((t) => t.box === box)?.table
      if (!table) return
      const origin = diagram.positions[box.id]!
      const index = Math.floor((p.y - origin.y - anchor(0) + row / 2) / row)
      const column = table.columns[index]
      if (!column?.note) return
      return {
        id: column.id,
        title: table.name + '.' + column.name,
        text: column.note,
        x: origin.x + box.width - 18,
        y: origin.y + anchor(index) + row / 2,
      }
    }
    const group = diagram.groups.find(
      (g) => p.x >= g.x && p.x <= g.x + g.width && p.y >= g.y && p.y <= g.y + 36,
    )
    if (group?.group.note)
      return {
        id: group.id,
        title: group.group.name,
        text: group.group.note,
        x: group.x + 24,
        y: group.y + 32,
      }
  }
  function show(p: Point, box?: Box, immediate = false) {
    const item = lookup(p, box)
    if (!item) return clear()
    if (item.id === pending) return
    clear()
    pending = item.id
    const v = viewport.view
    timer = window.setTimeout(
      () => {
        note.value = { ...item, x: item.x * v.scale + v.x, y: item.y * v.scale + v.y }
      },
      immediate ? 0 : 300,
    )
  }
  watch([() => viewport.view, () => diagram.tables, () => diagram.positions], clear)
  onScopeDispose(clear)
  return { note, show, clear }
}
