import { projectDetails, projectGroups, type DetailLevel } from '@/domain/diagram/projection'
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
    if (!show) selection.choose(selection.ids.filter((id) => points.value[id]))
  })
  const locked = computed(() => new Set(pinned.value))
  const schema = useSchemaStore()
  const notePositions = shallowRef<Positions>({})
  const positions = shallowRef<Positions>({})
  const routes = shallowRef<Record<string, number[]>>({})
  const colors = shallowRef<Record<string, number>>({})
  const options = shallowRef(defaultOptions())
  const layout = ref('')
  const detailLevel = ref<DetailLevel>('all')
  const tableDetailOverrides = shallowRef<Record<string, DetailLevel>>({})
  const collapsedGroupIds = shallowRef<string[]>([])
  const details = computed(() =>
    projectDetails(schema.snapshot, detailLevel.value, tableDetailOverrides.value, collapsed.value),
  )
  const allBoxes = computed(() => {
    if (!schema.snapshot.tables.length) return []
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.font = '500 13px Inter, sans-serif'
    const { tables, folded } = details.value
    return tables.map((t) =>
      measure(t, (s) => ctx.measureText(s).width, folded.has(t.id), settings.metadata),
    )
  })
  const hidden = shallowRef<string[]>([])
  const excluded = computed(() => new Set(hidden.value))
  const visibleBoxes = computed(() => allBoxes.value.filter((b) => !excluded.value.has(b.id)))
  const visibleRefs = computed(() =>
    details.value.refs.filter(
      (r) => !excluded.value.has(r.from.table) && !excluded.value.has(r.to.table),
    ),
  )
  const groups = computed(() => {
    if (!showGroups.value) return []
    const folded = new Set(collapsedGroupIds.value)
    return frames(
      schema.snapshot.groups,
      visibleBoxes.value,
      positions.value,
      settings.groupPadding,
    ).map((g) => {
      const lockedGroup = g.group.members.some((id) => locked.value.has(id))
      if (folded.has(g.id))
        return { ...g, locked: lockedGroup, collapsed: true, width: 252, height: 64 }
      return { ...g, locked: lockedGroup }
    })
  })
  const foldedGroups = computed(() =>
    collapsedGroupIds.value.length && showGroups.value
      ? groups.value.filter((g) => g.collapsed)
      : [],
  )
  const lockedGroups = computed(
    () => new Set(foldedGroups.value.filter((g) => g.locked).map((g) => g.id)),
  )
  const projection = computed(() => projectGroups(foldedGroups.value, visibleRefs.value))
  const points = computed(() => {
    if (!foldedGroups.value.length) return positions.value
    const next = { ...positions.value }
    for (const g of foldedGroups.value) next[g.id] = { x: g.x, y: g.y }
    return next
  })
  const refs = computed(() => projection.value.links)
  const boxes = computed(() => [
    ...visibleBoxes.value.filter((b) => !projection.value.owners.has(b.id)),
    ...foldedGroups.value.map(({ id, width, height }) => ({ id, width, height, collapsed: true })),
  ])
  const lines = computed(() => paths(boxes.value, points.value, refs.value, routes.value))
  function members(ids: string[]) {
    const byGroup = new Map(groups.value.map((g) => [g.id, g.group.members]))
    return [...new Set(ids.flatMap((id) => byGroup.get(id) ?? [id]))]
  }
  function setDetail(ids: string[], level?: DetailLevel) {
    const overrides = { ...tableDetailOverrides.value }
    for (const id of ids) {
      if (level) overrides[id] = level
      else delete overrides[id]
    }
    tableDetailOverrides.value = overrides
    const updated = new Set(ids)
    collapsed.value = collapsed.value.filter((id) => !updated.has(id))
    selection.column = ''
  }
  watch([boxes, showGroups], () => {
    const valid = new Set([...boxes.value, ...cards.value].map((b) => b.id))
    if (selection.ids.some((id) => !valid.has(id)))
      selection.choose(selection.ids.filter((id) => valid.has(id)))
  })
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
      bounds(boxes.value, points.value, lines.value),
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
        table: details.value.tables[i]!,
        color: schema.snapshot.tables[i]!.headerColor ?? tableColor(colors.value[box.id] ?? i),
      }))
      .filter(({ box }) => !excluded.value.has(box.id) && !projection.value.owners.has(box.id)),
  )
  return {
    detailLevel,
    tableDetailOverrides,
    collapsedGroupIds,
    points,
    members,
    setDetail,
    foldedGroups,
    lockedGroups,
    visibleBoxes,
    visibleRefs,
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
