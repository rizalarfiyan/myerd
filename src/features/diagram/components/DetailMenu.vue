<script setup lang="ts">
import { computed, ref } from 'vue'
import Menu from 'primevue/menu'
import { IconListDetails, IconCheck } from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import type { DetailLevel } from '@/domain/diagram/projection'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
const emit = defineEmits<{ focus: [] }>()
const diagram = useDiagramStore(),
  selection = useSelectionStore()
const { layout } = useWorkspaceSession()
const menu = ref<InstanceType<typeof Menu>>()
const selected = computed(() =>
  diagram.members(selection.ids).filter((id) => diagram.positions[id]),
)
const levels = [
  ['all', 'All fields'],
  ['keys', 'Keys only'],
  ['name', 'Table name'],
] as const
function option(label: string, level?: DetailLevel, local = false) {
  const active = local
    ? selected.value.every((id) => diagram.tableDetailOverrides[id] === level)
    : diagram.detailLevel === level
  return {
    label,
    active,
    command: () => {
      layout.cancel()
      if (local) diagram.setDetail(selected.value, level)
      else if (level) diagram.detailLevel = level
      diagram.routes = {}
      selection.column = ''
      emit('focus')
    },
  }
}
const items = computed(() => {
  const sections = [
    { label: 'Project default', items: levels.map(([id, label]) => option(label, id)) },
  ]
  if (selected.value.length)
    sections.push({
      label: 'Selected tables',
      items: [
        option('Use project default', undefined, true),
        ...levels.map(([id, label]) => option(label, id, true)),
      ],
    })
  return sections
})
</script>
<template>
  <AppIconButton
    label="Detail level"
    :icon="IconListDetails"
    aria-haspopup="menu"
    @click="menu?.toggle($event)"
  />
  <Menu ref="menu" popup :model="items">
    <template #item="{ item, props }"
      ><a v-bind="props.action" class="text-sm"
        ><span class="size-4"><IconCheck v-if="item.active" class="text-primary" :size="16" /></span
        >{{ item.label }}</a
      ></template
    >
  </Menu>
</template>
