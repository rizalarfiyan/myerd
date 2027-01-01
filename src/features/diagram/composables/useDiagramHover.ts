import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { anchor, row, type Box } from '@/domain/diagram/geometry'
import type { Point } from '@/domain/diagram/types'
import type { Column, Schema } from '@/domain/schema/types'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import type { SceneRef } from './useDiagramDrag'

export type HoverNote = Point & {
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
    if (x < 0 || x > viewport.size.width || y < 0 || y > viewport.size.height) return
    return { ...item, x, y }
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
        x: Math.min(
          origin.x + box.width,
          (viewport.size.width - 1 - viewport.view.x) / viewport.view.scale,
        ),
        y: origin.y + anchor(index) + row / 2,
      }
    }
    scene.value?.rowHover()
    if (box) return
    const g = diagram.groups.find(
      (g) => p.x >= g.x && p.x <= g.x + g.width && p.y >= g.y && p.y <= g.y + 30,
    )
    if (g?.group.note)
      return { id: g.id, title: g.group.name, text: g.group.note, x: p.x, y: g.y + 26 }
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
