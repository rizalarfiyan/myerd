<script setup lang="ts">
import { ref, computed } from 'vue'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import { useConfirm } from 'primevue/useconfirm'
import {
  IconChevronDown,
  IconDatabase,
  IconPlus,
  IconPencil,
  IconCopy,
  IconTrash,
  IconCheck,
} from '@tabler/icons-vue'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useProjectStore } from '../stores/project'
import ProjectFormDialog from './ProjectFormDialog.vue'
const projects = useProjectStore()
const session = useWorkspaceSession()
const menu = ref<InstanceType<typeof Menu>>()
const mode = ref<'create' | 'duplicate' | 'rename'>()
const confirm = useConfirm()
function remove() {
  confirm.require({
    header: 'Delete project',
    message: 'Delete “' + projects.name + '” from this browser? This cannot be undone.',
    acceptLabel: 'Delete project',
    rejectLabel: 'Cancel',
    acceptProps: { severity: 'danger' },
    rejectProps: { severity: 'secondary', text: true },
    accept: session.remove,
  })
}
const items = computed(() => [
  { label: 'New project', glyph: IconPlus, command: () => (mode.value = 'create') },
  { label: 'Rename project', glyph: IconPencil, command: () => (mode.value = 'rename') },
  { label: 'Duplicate project', glyph: IconCopy, command: () => (mode.value = 'duplicate') },
  { label: 'Delete project', glyph: IconTrash, command: remove, danger: true },
  { separator: true },
  {
    label: 'Local projects',
    items: [
      { label: projects.name, glyph: IconCheck },
      ...projects.projects
        .filter((p) => p.id !== projects.id)
        .map((p) => ({ label: p.name, glyph: IconDatabase, command: () => session.switchTo(p) })),
    ],
  },
])
</script>
<template>
  <Button
    text
    severity="secondary"
    title="Projects"
    aria-haspopup="menu"
    :disabled="!projects.session || projects.busy"
    class="min-w-0 gap-2 px-2 text-sm font-semibold text-color"
    @click="menu?.toggle($event)"
  >
    <IconDatabase :size="17" class="hidden text-muted sm:block" /><span
      class="max-w-[22vw] truncate"
      >{{ projects.name }}</span><IconChevronDown :size="15" />
  </Button>
  <Menu ref="menu" popup :model="items" class="max-h-[70dvh] w-60 overflow-auto">
    <template #item="{ item, props }">
      <a v-bind="props.action" :class="{ 'text-red-500!': item.danger }">
        <component :is="item.glyph" :size="17" /><span class="truncate">{{ item.label }}</span>
      </a>
    </template>
  </Menu>
  <ProjectFormDialog v-model="mode" />
</template>
