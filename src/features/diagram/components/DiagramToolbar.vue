<script setup lang="ts">
import {
  IconPointer,
  IconHandStop,
  IconSitemap,
  IconChevronDown,
  IconGridDots,
  IconTags,
  IconMap,
} from '@tabler/icons-vue'
import Toolbar from 'primevue/toolbar'
import Button from 'primevue/button'
import ToggleButton from 'primevue/togglebutton'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import { useSelectionStore } from '../stores/selection'
const emit = defineEmits<{ focus: []; settings: [] }>()
const selection = useSelectionStore(),
  diagram = useDiagramStore(),
  editor = useEditorStore(),
  viewport = useViewportStore()
const { layout } = useWorkspaceSession()
const toggles = [
  { key: 'grid', label: 'Toggle grid', icon: IconGridDots },
  { key: 'labels', label: 'Relationship labels', icon: IconTags },
  { key: 'mini', label: 'Toggle minimap', icon: IconMap },
] as const
function mode(pan: boolean) {
  selection.pan = pan
  emit('focus')
}
</script>
<template>
  <Toolbar class="floating absolute top-4 flex-nowrap gap-1 p-1" aria-label="Diagram tools">
    <template #start>
      <AppIconButton
        :icon="IconPointer"
        label="Select"
        :active="!selection.pan"
        @click="mode(false)"
      />
      <AppIconButton :icon="IconHandStop" label="Pan" :active="selection.pan" @click="mode(true)" />
    </template>
    <template #center>
      <div class="flex items-center border-x border-line px-1">
        <Button
          text
          severity="secondary"
          title="Auto layout"
          aria-label="Auto layout"
          class="h-8 px-2 text-[13px]"
          :disabled="!diagram.boxes.length || editor.parsing || !!editor.error"
          @click="layout.arrange()"
        >
          <IconSitemap :size="17" /><span class="hidden lg:inline">Auto layout</span>
        </Button>
        <AppIconButton
          label="Layout settings"
          :icon="IconChevronDown"
          class="w-6"
          @click="emit('settings')"
        />
      </div>
    </template>
    <template #end>
      <ToggleButton
        v-for="item in toggles"
        :key="item.key"
        v-tooltip.bottom="item.label"
        :aria-label="item.label"
        :model-value="viewport[item.key]"
        @update:model-value="viewport.toggle(item.key)"
        unstyled
        class="grid size-8 place-items-center rounded-lg hover:bg-emphasis"
        :class="[
          viewport[item.key] ? 'text-primary' : 'text-muted',
          { 'hidden lg:grid': item.key === 'mini' },
        ]"
      >
        <component :is="item.icon" :size="18" />
      </ToggleButton>
    </template>
  </Toolbar>
</template>
