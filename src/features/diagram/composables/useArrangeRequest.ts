import { useConfirm } from 'primevue/useconfirm'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useProjectStore } from '@/features/projects/stores/project'
import { useDiagramStore } from '../stores/diagram'
import type { Arrangement } from '@/domain/diagram/arrange'
export function useArrangeRequest() {
  const confirm = useConfirm(),
    { layout } = useWorkspaceSession()
  const diagram = useDiagramStore(),
    editor = useEditorStore(),
    projects = useProjectStore()
  const names = {
    layered: 'Layered',
    compact: 'Compact',
    pipeline: 'Pipeline',
    snowflake: 'Snowflake',
  }
  function request(mode: Arrangement = 'layered', direction = diagram.options.direction) {
    if (editor.parsing || editor.error || !diagram.boxes.length) return
    const session = projects.session,
      revision = editor.revision
    confirm.require({
      header: 'Apply layout?',
      message:
        names[mode] + ' layout will reposition unpinned tables. Pinned items will stay in place.',
      acceptLabel: 'Apply layout',
      rejectLabel: 'Cancel',
      defaultFocus: 'reject',
      accept: () => {
        if (session === projects.session && revision === editor.revision)
          layout.arrange({ mode, direction })
      },
    })
  }
  function retry() {
    const last = layout.last()
    if (last) request(last.mode, last.direction)
  }
  return { request, retry }
}
