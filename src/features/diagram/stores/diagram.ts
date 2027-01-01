import { useSettingsStore } from '@/features/settings/stores/settings'
import { useSelectionStore } from './selection'
import { defineStore } from 'pinia'
import { shallowRef, ref, computed, watch } from 'vue'
import { measure, paths, bounds } from '@/domain/diagram/geometry'
import type { Positions } from '@/domain/diagram/types'
import { defaultOptions } from '@/domain/project/project'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { frames, measureNote, placeNotes } from '@/domain/diagram/annotations'
import { union } from '@/domain/diagram/navigation'
import { tableColor } from '../rendering/palette'

export const useDiagramStore = defineStore('diagram', () => {
  const settings = useSettingsStore()
  const collapsed = shallowRef<string[]>([]),
    pinned = shallowRef<string[]>([])
  const showNotes = ref(true),
    showGroups = ref(true)
  const selection = useSelectionStore()
  watch(showNotes, (show) => {
    if (!show) selection.choose(selection.ids.filter((id) => positions.value[id]))
  })
  const locked = computed(() => new Set(pinned.value))
  const schema = useSchemaStore()
  const notePositions = shallowRef<Positions>({})
  const positions = shallowRef<Positions>({})
  const routes = shallowRef<Record<string, number[]>>({})
  const colors = shallowRef<Record<string, number>>({})
  const options = shallowRef(defaultOptions())
  const layout = ref('')
  const allBoxes = computed(() => {
    if (!schema.snapshot.tables.length) return []
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.font = '500 13px Inter, sans-serif'
    const folded = new Set(collapsed.value)
    return schema.snapshot.tables.map((t) =>
      measure(t, (s) => ctx.measureText(s).width, folded.has(t.id), settings.metadata),
    )
  })
  const hidden = shallowRef<string[]>([])
  const excluded = computed(() => new Set(hidden.value))
  const boxes = computed(() => allBoxes.value.filter((b) => !excluded.value.has(b.id)))
  const refs = computed(() =>
    schema.snapshot.refs.filter(
      (r) => !excluded.value.has(r.from.table) && !excluded.value.has(r.to.table),
    ),
  )
  const lines = computed(() => paths(boxes.value, positions.value, refs.value, routes.value))
  const groups = computed(() =>
    showGroups.value
      ? frames(schema.snapshot.groups, boxes.value, positions.value, settings.groupPadding)
      : [],
  )
  const allCards = computed(() => {
    if (!schema.snapshot.notes.length) return []
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.font = '13px Inter,sans-serif'
    return schema.snapshot.notes.map((n) => measureNote(n, (s) => ctx.measureText(s).width))
  })
  const cards = computed(() => (showNotes.value ? allCards.value : []))
  const content = computed(() =>
    groups.value.reduce(
      (rect, g) => union(rect, g),
      bounds(boxes.value, positions.value, lines.value),
    ),
  )
  const extent = computed(() => {
    if (!cards.value.length) return content.value
    const rect = bounds(cards.value, notePositions.value)
    return boxes.value.length ? union(content.value, rect) : rect
  })
  const hasContent = computed(() => !!(cards.value.length || boxes.value.length))
  function reconcileNotes(saved = notePositions.value) {
    notePositions.value = placeNotes(allCards.value, saved, content.value)
  }
  const tables = computed(() =>
    allBoxes.value
      .map((box, i) => ({
        box,
        table: schema.snapshot.tables[i]!,
        color: schema.snapshot.tables[i]!.headerColor ?? tableColor(colors.value[box.id] ?? i),
      }))
      .filter(({ box }) => !excluded.value.has(box.id)),
  )
  return {
    showNotes,
    showGroups,
    pinned,
    locked,
    collapsed,
    allCards,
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
    cards,
    notePositions,
    groups,
    hasContent,
    reconcileNotes,
    lines,

    extent,
    tables,
  }
})
