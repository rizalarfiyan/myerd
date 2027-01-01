<script setup lang="ts">
import { ref, onScopeDispose } from 'vue'
import { IconMaximize, IconTable, IconLayoutSidebarLeftExpand } from '@tabler/icons-vue'
import Message from 'primevue/message'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useNotice } from '@/composables/useNotice'
import { useViewportStore } from '../stores/viewport'
import DiagramSidebar from './sidebar/DiagramSidebar.vue'
import ShortcutHelp from './ShortcutHelp.vue'
import { useDiagramStore } from '../stores/diagram'
import DiagramCanvas from './DiagramCanvas.vue'
import DiagramToolbar from './DiagramToolbar.vue'
import DiagramZoomControls from './DiagramZoomControls.vue'
import DiagramMinimap from './DiagramMinimap.vue'
import DiagramStatusBar from './DiagramStatusBar.vue'
defineProps<{ editorHidden: boolean }>()
defineEmits<{ show: []; settings: [] }>()
const viewport = useViewportStore(),
  editor = useEditorStore(),
  schema = useSchemaStore()
const canvas = ref<InstanceType<typeof DiagramCanvas>>()
const sidebar = ref<InstanceType<typeof DiagramSidebar>>()
function openSearch() {
  search.value = true
  sidebar.value?.focusInput()
}
function closeSearch() {
  search.value = false
  canvas.value?.focus()
}
const notify = useNotice()
const diagram = useDiagramStore()
const search = ref(false),
  help = ref(false)
const full = ref(false)
function updateFullscreen() {
  full.value = document.fullscreenElement === document.documentElement
}
document.addEventListener('fullscreenchange', updateFullscreen)
onScopeDispose(() => document.removeEventListener('fullscreenchange', updateFullscreen))
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('Fullscreen unavailable')
  }
}
</script>
<template>
  <section class="flex h-full min-h-0 flex-col" :class="{ 'fixed inset-0 z-50': full }">
    <div class="@container relative flex min-h-0 flex-1">
      <div class="relative min-w-0 flex-1 overflow-hidden bg-workspace">
        <DiagramCanvas ref="canvas" @search="openSearch" @help="help = true" />

        <ShortcutHelp v-model="help" />
        <AppIconButton
          v-if="editorHidden && !full"
          :icon="IconLayoutSidebarLeftExpand"
          label="Show editor"
          class="floating top-4 left-2 size-10"
          @click="$emit('show')"
        />
        <DiagramToolbar
          :class="editorHidden && !full ? 'left-14' : 'left-4'"
          @focus="canvas?.focus()"
          @search="openSearch"
          @settings="$emit('settings')"
        />
        <AppIconButton
          label="Fullscreen"
          :icon="IconMaximize"
          class="floating top-4 right-4 hidden size-10 md:flex"
          @click="fullscreen"
        />
        <div
          v-if="!schema.snapshot.tables.length && !diagram.cards.length"
          class="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-3 text-muted"
        >
          <IconTable :size="32" />{{
            editor.parsing ? 'Reading schema…' : 'Add a table in the editor to begin'
          }}
        </div>
        <Message
          v-else-if="editor.error || schema.snapshot.warning"
          severity="warn"
          class="absolute top-18 left-1/2 -translate-x-1/2"
          size="small"
        >
          <span v-if="editor.error">Showing last valid diagram</span
          ><span v-else>{{ schema.snapshot.warning }}</span>
        </Message>
        <DiagramZoomControls @help="help = true" />
        <button
          v-if="diagram.hidden.length"
          class="floating top-18 left-4 px-3 py-1 text-xs"
          @click="openSearch"
        >
          {{ diagram.hidden.length }} hidden
        </button>
        <DiagramMinimap v-if="viewport.mini && diagram.hasContent" />
      </div>
      <DiagramSidebar v-if="search" ref="sidebar" @close="closeSearch" />
    </div>
    <DiagramStatusBar />
  </section>
</template>
