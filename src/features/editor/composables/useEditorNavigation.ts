import {
  inject,
  provide,
  shallowRef,
  watchPostEffect,
  onMounted,
  onBeforeUnmount,
  type InjectionKey,
  type Ref,
} from 'vue'
import type { editor } from 'monaco-editor-core/esm/vs/editor/editor.api'
import type { Column } from '@/domain/schema/types'
import { useNotice } from '@/composables/useNotice'
import { useEditorStore } from '../stores/editor'
import { useProjectStore } from '@/features/projects/stores/project'
type Command = { range: NonNullable<Column['location']> } | { text: string; placeholder: string }
type Request = { command: Command; revision: number; session: number }
const key: InjectionKey<ReturnType<typeof createNavigation>> = Symbol('editor navigation')
function createNavigation(hidden: Ref<boolean>) {
  const state = useEditorStore(),
    project = useProjectStore(),
    notify = useNotice()
  const pending = shallowRef<Request>()
  function send(command: Command) {
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => notify('Exit fullscreen to view the editor.'))
    hidden.value = false
    pending.value = { command, revision: state.revision, session: project.session }
  }
  function reveal(col: Column) {
    if (state.parsing || state.error || state.valid !== state.source || !col.location)
      return notify('Resolve DBML errors or wait for parsing to finish.')
    send({ range: col.location })
  }
  return { pending, reveal, send }
}
export function provideNavigation(hidden: Ref<boolean>) {
  provide(key, createNavigation(hidden))
}
export const useNavigation = () => inject(key)!
export function useEditorNavigation(getEditor: () => editor.IStandaloneCodeEditor) {
  const { pending } = useNavigation()
  const state = useEditorStore(),
    project = useProjectStore()
  const ready = shallowRef(false)
  onMounted(() => (ready.value = true))
  onBeforeUnmount(() => (ready.value = false))
  watchPostEffect(() => {
    const req = pending.value
    if (!ready.value || !req) return
    pending.value = undefined
    if (project.session !== req.session || state.revision !== req.revision) return
    const ed = getEditor(),
      model = ed.getModel()!
    const cmd = req.command
    ed.layout()
    ed.focus()
    if ('range' in cmd) {
      const { start, end } = cmd.range
      ed.setSelection({
        startLineNumber: start.line,
        startColumn: start.column,
        endLineNumber: end.line,
        endColumn: end.column,
      })
    } else {
      const offset = model.getValueLength()
      const p = model.getPositionAt(offset)
      const text = (offset ? '\n\n' : '') + cmd.text
      ed.pushUndoStop()
      ed.executeEdits('diagram', [
        {
          range: {
            startLineNumber: p.lineNumber,
            startColumn: p.column,
            endLineNumber: p.lineNumber,
            endColumn: p.column,
          },
          text,
        },
      ])
      ed.pushUndoStop()
      const start = model.getPositionAt(model.getValue().indexOf(cmd.placeholder, offset))
      ed.setSelection({
        startLineNumber: start.lineNumber,
        startColumn: start.column,
        endLineNumber: start.lineNumber,
        endColumn: start.column + cmd.placeholder.length,
      })
    }
    ed.revealRangeInCenter(ed.getSelection()!)
  })
}
