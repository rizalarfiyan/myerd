import { useSettingsStore } from '@/features/settings/stores/settings'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { project } from '@/domain/project/project'
import { useNotice } from '@/composables/useNotice'
import { readText } from '../services/files'
export function useProjectImport() {
  const settings = useSettingsStore(),
    session = useWorkspaceSession()
  const notify = useNotice()
  return async function importFile(file: File) {
    try {
      const source = await readText(file, settings.limit)
      const result = await session.parseSource(source)
      if (result.error) throw new Error('Line ' + result.error.line + ' · ' + result.error.message)
      await session.switchTo(
        project(file.name.replace(/\.dbml$/i, '') || 'Imported project', source),
      )
    } catch (e) {
      notify('Import failed. ' + (e instanceof Error ? e.message : 'Check your file.'))
    }
  }
}
