import type { Schema } from '@/domain/schema/types'
import { provide, inject, onMounted, onScopeDispose, type InjectionKey } from 'vue'
import { example } from '@/domain/project/example'
import { project, type Project } from '@/domain/project/project'
import { useProjectStore } from '@/features/projects/stores/project'
import { useProjectRecord } from '@/features/projects/composables/useProjectRecord'
import { useAutoSave } from '@/features/projects/composables/useAutoSave'
import { useSchemaSync } from '@/features/editor/composables/useSchemaSync'
import { load, commit } from '@/services/persistence/projects'
import { createParserClient } from '@/services/parser/client'
import { useNotice } from './useNotice'
import { useKeyboardShortcuts } from './useKeyboardShortcuts'

const key: InjectionKey<ReturnType<typeof createSession>> = Symbol('workspace')
export function provideSession() {
  provide(key, createSession())
}
export function useWorkspaceSession() {
  const session = inject(key)
  if (!session) throw new Error('Workspace session missing')
  return session
}
function createSession() {
  const projects = useProjectStore()
  const record = useProjectRecord()
  const parser = createParserClient()
  const sync = useSchemaSync(parser.parseSource)
  const autosave = useAutoSave(record)
  const notify = useNotice()
  let disposed = false
  function open(p: Project, first = false, imported?: Schema) {
    if (disposed) return
    sync.invalidate()
    record.restore(p, first)
    if (imported) sync.accept(imported)
    else void sync.validate(true)
  }
  async function start() {
    try {
      const { projects: list, last } = await load()
      projects.projects = list
      const p = list.find((p) => p.id === last) ?? list[0]
      open(p ?? example(), !p)
    } catch {
      autosave.markUnavailable()
      open(example(), true)
      notify('Could not open local projects. Download your work before leaving.')
    }
  }
  async function switchTo(p: Project, imported?: Schema) {
    if (projects.busy) return
    if (await autosave.save()) open(p, false, imported)
    else if (projects.saving !== 'Save failed') notify('Project changed while saving. Try again.')
  }
  function duplicate(name: string) {
    return switchTo({ ...record.snapshot(), id: crypto.randomUUID(), created: Date.now(), name })
  }
  async function remove() {
    if (projects.busy) return
    projects.busy = true
    sync.invalidate()
    try {
      await autosave.drain()
      const others = projects.projects.filter((p) => p.id !== projects.id)
      const next = others[0] ?? project('Untitled')
      await commit(next, projects.id)
      projects.projects = others
      open(next)
    } catch {
      notify('Could not delete project. Check browser storage.')
      void sync.validate()
    } finally {
      projects.busy = false
    }
  }
  useKeyboardShortcuts(autosave.save)
  onMounted(start)
  onScopeDispose(() => {
    disposed = true
    parser.dispose()
  })
  return {
    parseSource: parser.parseSource,
    switchTo,
    duplicate,
    remove,
    save: autosave.save,
    edit: sync.edit,
    layout: sync.layout,
  }
}
