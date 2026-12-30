<script setup lang="ts">
import { ref } from 'vue'
import Menu from 'primevue/menu'
import {
  IconChevronDown,
  IconArrowRight,
  IconGridDots,
  IconSnowflake,
  IconColumns3,
  IconAdjustments,
} from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
defineProps<{ disabled: boolean }>()
const emit = defineEmits<{ settings: [] }>()
const { layout } = useWorkspaceSession()
const menu = ref<InstanceType<typeof Menu>>()
const choices = [
  {
    label: 'Left to right',
    mode: 'layered',
    glyph: IconArrowRight,
    description: 'Follow foreign-key chains from left to right.',
  },
  {
    label: 'Pipeline',
    mode: 'pipeline',
    glyph: IconColumns3,
    description: 'Stack tables by group and dependency stage.',
  },
  {
    label: 'Snowflake',
    mode: 'snowflake',
    glyph: IconSnowflake,
    description: 'Place the most connected tables in the center.',
  },
  {
    label: 'Compact',
    mode: 'compact',
    glyph: IconGridDots,
    description: 'Pack tables into a compact rectangle.',
  },
] as const
const items = [
  ...choices.map((c) => ({
    ...c,
    command: () => layout.arrange({ mode: c.mode, direction: 'RIGHT' }),
  })),
  { separator: true },
  { label: 'Layout settings', glyph: IconAdjustments, command: () => emit('settings') },
]
</script>
<template>
  <AppIconButton
    label="Arrange tables"
    :disabled="disabled"
    :icon="IconChevronDown"
    class="w-6"
    aria-haspopup="menu"
    @click="menu?.toggle($event)"
  />
  <Menu ref="menu" popup :model="items" class="w-[min(95vw,20rem)]">
    <template #item="{ item, props }">
      <a v-bind="props.action"
        ><component :is="item.glyph" :size="18" class="text-primary" />
        <span class="grid text-sm"
          ><span>{{ item.label }}</span
          ><small class="text-muted">{{ item.description }}</small></span
        ></a
      >
    </template>
  </Menu>
</template>
