import { useConfirm } from 'primevue/useconfirm'
import { useNotice } from '@/composables/useNotice'
import { useProjectStore } from '@/features/projects/stores/project'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useDiagramStore } from '@/features/diagram/stores/diagram'
import { useViewportStore } from '@/features/diagram/stores/viewport'
import { download } from '../services/files'
import { renderPng } from '../services/png'

export function useProjectExport() {
  const projects = useProjectStore(),
    editor = useEditorStore(),
    settings = useSettingsStore()
  const diagram = useDiagramStore(),
    viewport = useViewportStore()
  const confirm = useConfirm(),
    notify = useNotice()
  async function output(format: 'png' | 'dbml') {
    try {
      const name = projects.name + '.' + format
      const blob =
        format === 'png'
          ? await renderPng(diagram, settings.dark, viewport.labels)
          : new Blob([editor.source], { type: 'text/plain;charset=utf-8' })
      download(blob, name)
    } catch {
      notify('Export failed. Try again.')
    }
  }
  function png() {
    if (!editor.error) return output('png')
    confirm.require({
      header: 'Export last valid diagram',
      message: 'The current DBML has errors. The PNG will show the previous valid schema.',
      acceptLabel: 'Export PNG',
      rejectLabel: 'Cancel',
      accept: () => output('png'),
    })
  }
  return { png, dbml: () => output('dbml') }
}
