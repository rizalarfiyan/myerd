<script setup lang="ts">
import { computed } from 'vue'
import { IconTable, IconRelationManyToMany, IconList, IconPointFilled } from '@tabler/icons-vue'
import AppStatusBar from '@/components/layout/AppStatusBar.vue'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useDiagramStore } from '../stores/diagram'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
const diagram = useDiagramStore(),
  schema = useSchemaStore()
const { layout } = useWorkspaceSession()
function formatCount(name: string, count: number) {
  return count + ' ' + name + (count === 1 ? '' : 's')
}
const counts = computed(() => [
  { name: 'table', count: schema.snapshot.tables.length, icon: IconTable },
  { name: 'relationship', count: schema.snapshot.refs.length, icon: IconRelationManyToMany },
  { name: 'enum', count: schema.snapshot.enums.length, icon: IconList },
])
</script>
<template>
  <AppStatusBar>
    <span v-for="stat in counts" :key="stat.name" class="flex items-center gap-1.5">
      <component :is="stat.icon" :size="15" />
      {{ formatCount(stat.name, stat.count) }}
    </span>
    <button v-if="diagram.layout" class="ml-auto" @click="layout.arrange()">
      {{ diagram.layout }}
    </button>
    <span v-else class="ml-auto hidden items-center gap-1 lg:flex"
      ><IconPointFilled class="text-primary" :size="14" />Local workspace</span
    >
  </AppStatusBar>
</template>
