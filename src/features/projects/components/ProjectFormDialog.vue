<script setup lang="ts">
import { ref, watch } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Dialog from 'primevue/dialog'
import { useProjectStore } from '../stores/project'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { project } from '@/domain/project/project'
const mode = defineModel<'create' | 'duplicate' | 'rename'>()
const name = ref('')
const projects = useProjectStore()
const session = useWorkspaceSession()
const titles = { create: 'New project', rename: 'Rename project', duplicate: 'Duplicate project' }
watch(mode, (value) => {
  const defaults = { create: '', rename: projects.name, duplicate: projects.name + ' copy' }
  if (value) name.value = defaults[value]
})
function submit() {
  const title = name.value.trim()
  if (!title) return
  if (mode.value === 'create') void session.switchTo(project(title))
  if (mode.value === 'duplicate') void session.duplicate(title)
  if (mode.value === 'rename') projects.name = title
  mode.value = undefined
}
</script>
<template>
  <Dialog
    modal
    :visible="!!mode"
    :header="mode && titles[mode]"
    class="w-[min(92vw,25rem)]"
    @update:visible="mode = undefined"
  >
    <form v-if="mode" class="grid gap-3" @submit.prevent="submit">
      <label for="project-title">Project name</label>
      <InputText
        id="project-title"
        v-model="name"
        required
        maxlength="100"
        placeholder="Untitled"
        autofocus
      />
      <div class="mt-3 flex justify-end gap-2">
        <Button label="Cancel" text severity="secondary" @click="mode = undefined" />
        <Button
          type="submit"
          :disabled="!name.trim()"
          :label="mode === 'create' ? 'Create project' : titles[mode]"
        />
      </div>
    </form>
  </Dialog>
</template>
