import { onScopeDispose } from 'vue'
import { useProjectStore } from '@/features/projects/stores/project'
export function useKeyboardShortcuts(save: () => Promise<boolean>) {
  const project = useProjectStore()
  function key(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      void save()
    }
  }
  function beforeLeave(e: BeforeUnloadEvent) {
    if (project.session && project.saving !== 'Saved locally') {
      void save()
      e.preventDefault()
    }
  }
  window.addEventListener('keydown', key)
  window.addEventListener('beforeunload', beforeLeave)
  onScopeDispose(() => {
    window.removeEventListener('keydown', key)
    window.removeEventListener('beforeunload', beforeLeave)
  })
}
