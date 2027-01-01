import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { anchor, row, type Box } from '@/domain/diagram/geometry'
import type { Point, Size } from '@/domain/diagram/types'
import type { Column, Schema } from '@/domain/schema/types'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import type { SceneRef } from './useDiagramDrag'

export type HoverNote = Point &
  Size & {
    id: string
    title: string
    text?: string
    column?: Column
    enumeration?: Schema['enums'][number]
  }
export function useDiagramHover(scene: SceneRef) {
  const diagram = useDiagramStore(),
    viewport = useViewportStore(),
    schema = useSchemaStore()
  const active = shallowRef<HoverNote>()
  const note = computed(() => {
    const item = active.value
    if (!item) return
    const v = viewport.view
    const x = item.x * v.scale + v.x,
      y = item.y * v.scale + v.y
    const left = Math.max(0, x),
      top = Math.max(0, y)
    const width = Math.min(x + item.width * v.scale, viewport.size.width) - left
    const height = Math.min(y + item.height * v.scale, viewport.size.height) - top
    if (width <= 0 || height <= 0) return
    return { ...item, x: left, y: top, width, height }
  })
  const tables = computed(() => new Map(diagram.tables.map((t) => [t.box.id, t.table])))
  const enums = computed(
    () => new Map(schema.snapshot.enums.map((e) => [JSON.stringify([e.schema, e.name]), e])),
  )
  let opening: number,
    closing: number,
    pending = ''
  function keep() {
    clearTimeout(opening)
    pending = note.value?.id ?? ''
    clearTimeout(closing)
  }
  function clear() {
    clearTimeout(closing)
    clearTimeout(opening)
    pending = ''
    active.value = undefined
    scene.value?.rowHover()
  }
  function leave() {
    if (!pending && !note.value) return
    scene.value?.rowHover()
    keep()
    closing = window.setTimeout(clear, 220)
  }
  function columnAt(p: Point, box?: Box) {
    if (!box || box.collapsed) return
    const table = tables.value.get(box.id)
    if (!table) return
    const origin = diagram.positions[box.id]!
    const index = Math.floor((p.y - origin.y - anchor(0) + row / 2) / row)
    const column = table.columns[index]
    if (column) return { column, index, origin, table }
  }
  function lookup(p: Point, box?: Box): HoverNote | undefined {
    const hit = columnAt(p, box)
    if (hit && box) {
      const { table, column, index, origin } = hit
      scene.value?.rowHover({ id: box.id, index })
      const enumeration = column.enumId ? enums.value.get(column.enumId) : undefined
      return {
        id: column.id,
        title: table.name + '.' + column.name,
        text: column.note,
        column,
        enumeration,
        x: origin.x,
        y: origin.y + anchor(index) - row / 2,
        width: box.width,
        height: row,
      }
    }
    scene.value?.rowHover()
    if (box && !box.collapsed) return
    const g = diagram.groups.find(
      (g) =>
        (!box || box.id === g.id) &&
        p.x >= g.x &&
        p.x <= g.x + g.width &&
        p.y >= g.y &&
        p.y <= g.y + (g.collapsed ? g.height : 30),
    )
    if (g?.group.note)
      return {
        id: g.id,
        title: g.group.name,
        text: g.group.note,
        x: g.x,
        y: g.y,
        width: Math.min(g.width, Math.max(140, g.group.name.length * 9 + 32)),
        height: 30,
      }
  }
  function show(p: Point, box?: Box, immediate = false) {
    const item = lookup(p, box)
    if (!item) return leave()
    clearTimeout(closing)
    if (item.id === pending) return
    clearTimeout(opening)
    pending = item.id
    opening = window.setTimeout(
      () => {
        active.value = item
      },
      immediate ? 0 : 250,
    )
  }
  watch([() => diagram.tables, () => diagram.positions, () => diagram.groups], clear)
  onScopeDispose(clear)
  return { note, show, leave, clear, keep, columnAt }
}
