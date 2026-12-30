import { onScopeDispose, watch } from 'vue'
import { commit, load } from '@/services/persistence/projects'
import { useProjectStore } from '../stores/project'
import { useNotice } from '@/composables/useNotice'
import type { useProjectRecord } from './useProjectRecord'

export function useAutoSave(record: ReturnType<typeof useProjectRecord>) {
  const projects = useProjectStore()
  const notify = useNotice()
  let timer: number,
    version = 0,
    unavailable = false
  let pending = Promise.resolve()
  function dirty() {
    version++
    projects.saving = 'Unsaved'
    clearTimeout(timer)
    timer = window.setTimeout(save, 700)
  }
  watch(record.fields, dirty, { flush: 'sync' })
  onScopeDispose(() => clearTimeout(timer))
  function markUnavailable() {
    unavailable = true
  }
  async function save() {
    clearTimeout(timer)
    if (!projects.session || projects.busy) return false
    const ticket = version,
      session = projects.session,
      copy = record.snapshot()
    projects.saving = 'Saving…'
    let success = false
    pending = pending.then(async () => {
      try {
        if (unavailable) {
          projects.projects = (await load()).projects
          unavailable = false
        }
        await commit(copy)
        projects.remember(copy)
        if (ticket === version && session === projects.session) projects.saving = 'Saved locally'
        success = true
      } catch {
        projects.saving = 'Save failed'
        notify('Local storage unavailable or full. Export DBML or click Save failed to retry.')
      }
    })
    await pending
    return success && version === ticket && session === projects.session
  }
  async function drain() {
    clearTimeout(timer)
    await pending
    if (unavailable) throw new Error('Storage unavailable')
  }
  return { save, drain, markUnavailable }
}
