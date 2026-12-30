import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { Project } from '@/domain/project/project'

export const useProjectStore = defineStore('project', () => {
  const projects = shallowRef<Project[]>([])
  const id = ref(''),
    name = ref(''),
    created = ref(0),
    session = ref(0)
  const saving = ref('Loading'),
    busy = ref(false)
  function activate(record: Project) {
    id.value = record.id
    name.value = record.name
    created.value = record.created
    session.value++
  }
  function remember(record: Project) {
    projects.value = [record, ...projects.value.filter((p) => p.id !== record.id)]
  }
  return { projects, id, name, created, session, saving, busy, activate, remember }
})
