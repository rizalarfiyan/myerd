<script setup lang="ts">
import { computed } from 'vue'
import { IconTable, IconRelationManyToMany, IconList, IconPointFilled } from '@tabler/icons-vue'
import AppStatusBar from '@/components/layout/AppStatusBar.vue'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useDiagramStore } from '../stores/diagram'
import { useArrangeRequest } from '../composables/useArrangeRequest'
const diagram = useDiagramStore(),
  schema = useSchemaStore()
const { retry } = useArrangeRequest()
function formatCount(name: string, count: number) {
  return count + ' ' + name + (count === 1 ? '' : 's')
}
const counts = computed(() => [
  { name: 'table', count: diagram.visibleBoxes.length, icon: IconTable },
  { name: 'relationship', count: diagram.visibleRefs.length, icon: IconRelationManyToMany },
  { name: 'enum', count: schema.snapshot.enums.length, icon: IconList },
])
</script>
<template>
  <AppStatusBar>
    <span v-for="stat in counts" :key="stat.name" class="flex items-center gap-1.5">
      <component :is="stat.icon" :size="15" />
      {{ formatCount(stat.name, stat.count) }}
    </span>
    <button
      v-if="diagram.layout"
      class="ml-auto"
      :disabled="diagram.layout === 'Arranging…'"
      @click="retry"
    >
      {{ diagram.layout }}
    </button>
    <span v-else class="ml-auto hidden items-center gap-1 lg:flex"
      ><IconPointFilled class="text-primary" :size="14" />Local workspace</span
    >
  </AppStatusBar>
</template>
