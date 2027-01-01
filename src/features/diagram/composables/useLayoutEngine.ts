import { applyLayout } from '@/domain/diagram/projection'
import { onScopeDispose } from 'vue'
import type { Arrangement } from '@/domain/diagram/arrange'
import type { extract } from '@/services/layout/graph'
import { useProjectStore } from '@/features/projects/stores/project'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import { useCanvasNavigation } from './useCanvasNavigation'

export function useLayoutEngine() {
  const projects = useProjectStore(),
    schema = useSchemaStore(),
    editor = useEditorStore()
  const diagram = useDiagramStore(),
    viewport = useViewportStore()
  const { fitAll } = useCanvasNavigation()
  let worker: Worker | undefined
  let request = 0
  let last: { mode: Arrangement; direction: typeof diagram.options.direction } | undefined

  function cancel() {
    request++
    worker?.terminate()
    worker = undefined
    diagram.layout = ''
  }
  onScopeDispose(cancel)
  function valid(result: ReturnType<typeof extract>) {
    if (!result.routes) return false
    return (
      diagram.boxes.every(({ id }) => {
        const pt = result.positions?.[id]
        return pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)
      }) &&
      Object.values(result.routes).every(
        (r) => Array.isArray(r) && r.length >= 4 && r.length % 2 === 0 && r.every(Number.isFinite),
      )
    )
  }
  function arrange({
    initial = false,
    savedNotes,
    mode = 'layered',
    direction = diagram.options.direction,
  }: {
    initial?: boolean
    savedNotes?: typeof diagram.notePositions
    mode?: Arrangement
    direction?: typeof diagram.options.direction
  } = {}) {
    if (!diagram.boxes.length || editor.parsing || editor.error) return
    cancel()
    last = { mode, direction }
    const id = request
    diagram.layout = 'Arranging…'
    const boxes = diagram.boxes
    const before = viewport.view
    function failed() {
      if (id !== request) return
      cancel()
      diagram.layout = 'Layout failed · Retry'
    }
    try {
      worker = new Worker(new URL('../../../workers/layout.ts', import.meta.url), {
        type: 'module',
      })
      worker.onerror = failed
      worker.onmessage = ({ data }) => {
        if (id !== request) return
        if (boxes !== diagram.boxes) return cancel()
        if (
          !data ||
          data.id !== id ||
          data.revision !== editor.revision ||
          data.session !== projects.session ||
          data.project !== projects.id ||
          !valid(data)
        )
          return failed()
        diagram.positions = applyLayout(diagram.positions, data.positions, diagram.groups)
        diagram.routes = data.routes
        if (savedNotes) diagram.reconcileNotes(savedNotes)
        cancel()
        if (!initial || before === viewport.view) fitAll()
      }
      worker.postMessage({
        mode,
        input: {
          boxes: diagram.boxes,
          pins: [...diagram.boxes, ...diagram.cards]
            .filter((b) => diagram.locked.has(b.id) || diagram.lockedGroups.has(b.id))
            .map((b) => ({ ...b, ...(diagram.points[b.id] ?? diagram.notePositions[b.id]) })),
          refs: diagram.refs,
          groups: schema.snapshot.groups.map((g) => g.members),
          options: { ...diagram.options, direction },
        },
        id,
        session: projects.session,
        revision: editor.revision,
        project: projects.id,
      })
    } catch {
      failed()
    }
  }
  return { arrange, cancel, last: () => last }
}
