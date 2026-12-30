import { defineStore } from 'pinia'
import { shallowRef, ref, computed } from 'vue'
import { measure, paths, bounds } from '@/domain/diagram/geometry'
import type { Positions } from '@/domain/diagram/types'
import { defaultOptions } from '@/domain/project/project'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useSelectionStore } from './selection'
import { tableColor } from '../rendering/palette'

export const useDiagramStore = defineStore('diagram', () => {
  const schema = useSchemaStore()
  const selection = useSelectionStore()
  const positions = shallowRef<Positions>({})
  const routes = shallowRef<Record<string, number[]>>({})
  const colors = shallowRef<Record<string, number>>({})
  const options = shallowRef(defaultOptions())
  const layout = ref('')
  const allBoxes = computed(() => {
    if (!schema.snapshot.tables.length) return []
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.font = '500 13px Inter, sans-serif'
    return schema.snapshot.tables.map((t) => measure(t, (s) => ctx.measureText(s).width))
  })
  const hidden = shallowRef<string[]>([])
  const excluded = computed(() => new Set(hidden.value))
  const boxes = computed(() => allBoxes.value.filter((b) => !excluded.value.has(b.id)))
  const refs = computed(() =>
    schema.snapshot.refs.filter(
      (r) => !excluded.value.has(r.from.table) && !excluded.value.has(r.to.table),
    ),
  )
  const visiblePositions = computed(() => {
    const drag = selection.preview
    if (!drag) return positions.value
    return { ...positions.value, [drag.id]: drag.point }
  })
  const lines = computed(() => paths(boxes.value, positions.value, refs.value, routes.value))
  const previewLines = computed(() => {
    if (!selection.preview) return lines.value
    return paths(boxes.value, visiblePositions.value, refs.value, routes.value)
  })
  const extent = computed(() => bounds(boxes.value, positions.value, lines.value))
  const tables = computed(() =>
    allBoxes.value
      .map((box, i) => ({
        box,
        table: schema.snapshot.tables[i]!,
        color: tableColor(colors.value[box.id] ?? i),
      }))
      .filter(({ box }) => !excluded.value.has(box.id)),
  )
  return {
    hidden,
    excluded,
    allBoxes,
    refs,
    positions,
    routes,
    colors,
    options,
    layout,
    boxes,
    visiblePositions,
    lines,
    previewLines,
    extent,
    tables,
  }
})
