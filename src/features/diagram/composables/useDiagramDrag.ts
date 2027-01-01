import { snapIndex } from '@/domain/diagram/snapping'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { computed, watch, onScopeDispose, type ShallowRef } from 'vue'
import type { Point, Size } from '@/domain/diagram/types'
import { connectionIndex, translatedRoutes } from '@/domain/diagram/connections'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useProjectStore } from '@/features/projects/stores/project'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import { useSelectionStore } from '../stores/selection'
import type { createScene } from '../rendering/scene'
import { useCanvasNavigation } from './useCanvasNavigation'

export type SceneRef = ShallowRef<ReturnType<typeof createScene> | undefined>
type Gesture = {
  kind: 'box' | 'pan' | 'move'
  start: Point
  ids: string[]
  groupId?: string
  snap?: ReturnType<typeof snapIndex>
  delta?: Point
  rect?: Point & Size
}
export function useDiagramDrag(scene: SceneRef) {
  const settings = useSettingsStore()
  const diagram = useDiagramStore(),
    viewport = useViewportStore(),
    selection = useSelectionStore(),
    project = useProjectStore()
  const { layout } = useWorkspaceSession(),
    { pan } = useCanvasNavigation()
  const connections = computed(() => connectionIndex(diagram.boxes, diagram.refs))
  let drag: Gesture | undefined
  function buildIndex(ids: string[], groupId?: string) {
    const moving = new Set(ids)
    const boxes = [...diagram.boxes, ...diagram.cards].map((b) => ({
      ...b,
      ...(diagram.points[b.id] ?? diagram.notePositions[b.id]!),
    }))
    const fixed = boxes.filter((b) => !moving.has(b.id))
    const active = boxes.filter((b) => moving.has(b.id))
    for (const g of diagram.groups) {
      if (g.collapsed) continue
      if (g.id === groupId) active.push(g)
      else if (!g.group.members.some((id) => moving.has(id))) fixed.push(g)
    }
    if (active.length) return snapIndex(active, fixed)
  }
  function begin(kind: Gesture['kind'], start: Point, add = false, groupId?: string) {
    if (kind === 'move') layout.cancel()
    let ids: string[] = []
    if (kind === 'move')
      ids = selection.ids.filter((id) => !diagram.locked.has(id) && !diagram.lockedGroups.has(id))
    if (groupId && !ids.includes(groupId)) ids = diagram.members([groupId])
    if (kind === 'box' && add) ids = selection.ids
    drag = { kind, start, ids, groupId }
  }
  function move(pointer: Point, bypass = false) {
    if (!drag) return
    const { start, ids, kind } = drag
    const dx = pointer.x - start.x,
      dy = pointer.y - start.y
    if (!drag.delta && Math.hypot(dx, dy) < 3) return
    const v = viewport.view
    if (kind === 'pan') {
      drag.delta = { x: dx, y: dy }
      drag.start = pointer
      return pan(-dx, -dy)
    }
    const delta = { x: dx / v.scale, y: dy / v.scale }
    if (kind === 'box') {
      drag.delta = delta
      drag.rect = {
        x: (Math.min(start.x, pointer.x) - v.x) / v.scale,
        y: (Math.min(start.y, pointer.y) - v.y) / v.scale,
        width: Math.abs(delta.x),
        height: Math.abs(delta.y),
      }
      return scene.value?.marquee(drag.rect)
    }
    if (!drag.delta) {
      drag.snap = buildIndex(ids, drag.groupId)
      const tables = ids.filter((id) => diagram.points[id])
      scene.value?.start(
        ids,
        tables.length ? connections.value(tables, diagram.points, true) : undefined,
        drag.groupId,
      )
    }
    const snapped = bypass ? undefined : drag.snap?.(delta, v.scale, settings)
    drag.delta = snapped?.delta ?? delta
    scene.value?.move(drag.delta, snapped?.guides)
  }
  function finish(commit: boolean) {
    const current = drag
    drag = undefined
    if (!current?.delta) return
    const { kind, rect, ids, delta } = current
    if (rect) {
      scene.value?.marquee()
      if (!commit) return
      const hits = [...diagram.boxes, ...diagram.cards].filter((b) => {
        const p = diagram.points[b.id] ?? diagram.notePositions[b.id]!
        return (
          p.x <= rect.x + rect.width &&
          p.x + b.width >= rect.x &&
          p.y <= rect.y + rect.height &&
          p.y + b.height >= rect.y
        )
      })
      return selection.choose([...ids, ...hits.map((b) => b.id)])
    }
    if (kind !== 'move') return
    scene.value?.end()
    if (!commit) return
    const positions = { ...diagram.positions },
      notePositions = { ...diagram.notePositions }
    for (const id of diagram.members(ids)) {
      const points = positions[id] ? positions : notePositions
      const p = points[id]
      if (p) points[id] = { x: p.x + delta.x, y: p.y + delta.y }
    }
    const routes = translatedRoutes(diagram.lines, diagram.routes, new Set(ids), delta)
    diagram.$patch((state) => {
      state.routes = routes
      state.positions = positions
      state.notePositions = notePositions
    })
  }
  const cancel = () => finish(false)
  watch(
    [
      () => project.session,
      () => diagram.boxes,
      () => diagram.cards,
      () => diagram.pinned,
      () => diagram.layout,
    ],
    cancel,
    { flush: 'sync' },
  )
  watch(
    () => viewport.view,
    () => {
      if (drag?.kind !== 'pan') cancel()
    },
    { flush: 'sync' },
  )
  onScopeDispose(cancel)
  return {
    begin,
    move,
    moved: () => !!drag?.delta,
    active: () => !!drag,
    cancel,
    end: () => finish(true),
  }
}
