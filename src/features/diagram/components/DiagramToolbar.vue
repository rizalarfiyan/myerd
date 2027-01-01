<script setup lang="ts">
import { computed } from 'vue'
import { IconPointer, IconHandStop, IconSitemap, IconSearch } from '@tabler/icons-vue'
import ArrangementMenu from './ArrangementMenu.vue'
import Toolbar from 'primevue/toolbar'
import Button from 'primevue/button'
import DetailMenu from './DetailMenu.vue'
import DiagramTools from './DiagramTools.vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useDiagramCommands } from '../composables/useDiagramCommands'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import { useSelectionStore } from '../stores/selection'
const emit = defineEmits<{ focus: []; settings: []; search: [] }>()
const selection = useSelectionStore(),
  diagram = useDiagramStore(),
  editor = useEditorStore(),
  viewport = useViewportStore()
const commands = useDiagramCommands()
const disabled = computed(() => !diagram.boxes.length || editor.parsing || !!editor.error)
function mode(pan: boolean) {
  if (pan) commands.pan()
  else commands.select()
  emit('focus')
}
</script>
<template>
  <Toolbar class="floating absolute top-4 flex-nowrap gap-1 p-1" aria-label="Diagram tools">
    <template #start>
      <AppIconButton
        :icon="IconPointer"
        label="Select"
        shortcut="V"
        :active="!selection.pan"
        @click="mode(false)"
      />
      <AppIconButton
        :icon="IconHandStop"
        label="Pan"
        shortcut="H"
        :active="selection.pan"
        @click="mode(true)"
      />
    </template>
    <template #center>
      <div class="flex items-center border-x border-line px-1">
        <Button
          text
          severity="secondary"
          title="Auto layout"
          v-tooltip.bottom="'Auto layout (A)'"
          aria-label="Auto layout"
          class="h-8 px-2 text-[13px]"
          :disabled="disabled"
          @click="commands.layout()"
        >
          <IconSitemap :size="17" /><span v-if="viewport.size.width > 480">Auto layout</span>
        </Button>
        <ArrangementMenu :disabled="disabled" @settings="emit('settings')" />
      </div>
    </template>
    <template #end>
      <AppIconButton label="Search tables" :icon="IconSearch" @click="emit('search')" />
      <DetailMenu @focus="emit('focus')" />
      <DiagramTools @focus="emit('focus')" />
    </template>
  </Toolbar>
</template>
