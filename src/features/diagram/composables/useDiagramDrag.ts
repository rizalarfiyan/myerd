import { computed, watch, onScopeDispose, type ShallowRef } from 'vue'
import type { Point } from '@/domain/diagram/types'
import { connectionIndex } from '@/domain/diagram/connections'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useProjectStore } from '@/features/projects/stores/project'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import type { createScene } from '../rendering/scene'
import { useCanvasNavigation } from './useCanvasNavigation'

export type SceneRef = ShallowRef<ReturnType<typeof createScene> | undefined>
export function useDiagramDrag(scene: SceneRef) {
  const diagram = useDiagramStore(),
    viewport = useViewportStore(),
    projects = useProjectStore()
  const { layout } = useWorkspaceSession()
  const { navigate } = useCanvasNavigation()
  const connections = computed(() => connectionIndex(diagram.boxes, diagram.refs))
  let drag: { id: string; start: Point; origin: Point; point?: Point; note: boolean } | undefined

  function begin(id: string, start: Point) {
    if (id) layout.cancel()
    const note = !!diagram.notePositions[id]
    const origin = diagram.positions[id] ?? diagram.notePositions[id] ?? viewport.view
    drag = { id, start, origin, note }
  }
  function move(pointer: Point) {
    if (!drag) return
    const { id, start, origin, note } = drag
    const scale = id ? viewport.view.scale : 1
    const dx = pointer.x - start.x,
      dy = pointer.y - start.y
    if (!drag.point && Math.hypot(dx, dy) < 2) return
    const p = { x: origin.x + dx / scale, y: origin.y + dy / scale }
    if (!id) return navigate({ ...p, scale: viewport.view.scale })
    if (!drag.point) {
      scene.value?.start(id, note ? undefined : connections.value(id, diagram.positions))
    }
    drag.point = p
    scene.value?.move(p)
  }
  function finish(commit: boolean) {
    const current = drag
    drag = undefined
    if (!current?.point) return
    const { id, point, note, origin } = current
    scene.value?.end(commit ? point : origin)
    if (!commit) return
    if (note) diagram.notePositions = { ...diagram.notePositions, [id]: point }
    else diagram.positions = { ...diagram.positions, [id]: point }
  }
  const cancel = () => finish(false)
  watch(
    [() => projects.session, () => diagram.boxes, () => diagram.cards, () => diagram.layout],
    cancel,
    { flush: 'sync' },
  )
  watch(
    () => viewport.view,
    () => {
      if (drag?.id) cancel()
    },
    { flush: 'sync' },
  )
  onScopeDispose(cancel)
  return {
    begin,
    move,
    moved: () => !!drag?.point,
    active: () => !!drag,
    cancel,
    end: () => finish(true),
  }
}
