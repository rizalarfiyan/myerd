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
  delta?: Point
  rect?: Point & Size
}
export function useDiagramDrag(scene: SceneRef) {
  const diagram = useDiagramStore(),
    viewport = useViewportStore(),
    selection = useSelectionStore(),
    project = useProjectStore()
  const { layout } = useWorkspaceSession(),
    { pan } = useCanvasNavigation()
  const connections = computed(() => connectionIndex(diagram.boxes, diagram.refs))
  let drag: Gesture | undefined
  function begin(kind: Gesture['kind'], start: Point, add = false) {
    if (kind === 'move') layout.cancel()
    let ids: string[] = []
    if (kind === 'move') ids = selection.ids.filter((id) => !diagram.locked.has(id))
    if (kind === 'box' && add) ids = selection.ids
    drag = { kind, start, ids }
  }
  function move(pointer: Point) {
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
      const tables = ids.filter((id) => diagram.positions[id])
      scene.value?.start(
        ids,
        tables.length ? connections.value(tables, diagram.positions, true) : undefined,
      )
    }
    drag.delta = delta
    scene.value?.move(delta)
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
        const p = diagram.positions[b.id] ?? diagram.notePositions[b.id]!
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
    for (const id of ids) {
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
