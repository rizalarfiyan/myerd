<script setup lang="ts">
import { computed } from 'vue'
import {
  IconChevronDown,
  IconEye,
  IconEyeOff,
  IconTable,
  IconColumns,
  IconFolder,
} from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import type { SearchRow } from '@/domain/schema/search'
import { useDiagramStore } from '../../stores/diagram'
import HighlightedText from './HighlightedText.vue'
const props = defineProps<{ row: SearchRow; active: boolean; query: string }>()
defineEmits<{ toggle: []; expand: []; select: [] }>()
const diagram = useDiagramStore()
const hidden = computed(() => props.row.ids.every((id) => diagram.excluded.has(id)))
const icons = { group: IconFolder, table: IconTable, column: IconColumns }
</script>
<template>
  <div
    class="flex h-9 items-center gap-1 rounded-md pr-1 text-[13px] hover:bg-emphasis"
    :class="{
      'bg-primary/10 text-primary': active,
      'text-muted': hidden,
      'pl-2': row.kind === 'table',
      'pl-10': row.kind === 'column',
      'font-semibold': row.kind === 'group',
    }"
  >
    <button
      v-if="row.expanded !== undefined"
      class="grid size-6 shrink-0 place-items-center"
      :aria-expanded="row.expanded"
      :aria-label="(row.expanded ? 'Collapse ' : 'Expand ') + row.label"
      @click="$emit('expand')"
    >
      <IconChevronDown :size="14" :class="{ '-rotate-90': !row.expanded }" /></button
    ><span v-else-if="row.kind === 'table'" class="w-6 shrink-0" />
    <button
      class="flex h-full min-w-0 flex-1 items-center gap-2"
      :aria-label="row.label"
      @click="row.kind === 'group' ? $emit('expand') : $emit('select')"
    >
      <component :is="icons[row.kind]" :size="16" :style="{ color: row.color }" />
      <HighlightedText :text="row.label" :query="row.match ? query : ''" />
      <small v-if="row.kind === 'group'" class="text-muted">{{ row.ids.length }}</small>
    </button>
    <AppIconButton
      v-if="row.kind !== 'column'"
      :label="(hidden ? 'Show ' : 'Hide ') + row.label"
      :icon="hidden ? IconEyeOff : IconEye"
      @click="$emit('toggle')"
    />
  </div>
</template>
