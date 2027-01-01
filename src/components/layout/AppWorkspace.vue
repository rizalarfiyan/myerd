<script setup lang="ts">
import { provideNavigation } from '@/features/editor/composables/useEditorNavigation'
import { ref, onScopeDispose } from 'vue'
import Splitter from 'primevue/splitter'
import SplitterPanel from 'primevue/splitterpanel'
import DiagramWorkspace from '@/features/diagram/components/DiagramWorkspace.vue'
import EditorPanel from '@/features/editor/components/EditorPanel.vue'

defineEmits<{ settings: [] }>()
const hidden = ref(false)
provideNavigation(hidden)
const small = window.matchMedia('(max-width: 650px)')
const vertical = ref(small.matches)
function resize() {
  vertical.value = small.matches
}
small.addEventListener('change', resize)
onScopeDispose(() => small.removeEventListener('change', resize))
</script>
<template>
  <Splitter
    class="workspace-splitter min-h-0 flex-1 rounded-none border-0"
    :class="{ collapsed: hidden }"
    :layout="vertical ? 'vertical' : 'horizontal'"
    :gutter-size="4"
    :step="2"
  >
    <SplitterPanel :size="32" :min-size="24" class="min-h-0 min-w-0" :class="{ 'hidden!': hidden }">
      <EditorPanel @hide="hidden = true" />
    </SplitterPanel>
    <SplitterPanel :size="68" :min-size="35" class="min-h-0 min-w-0" :class="{ 'grow!': hidden }">
      <DiagramWorkspace
        :editor-hidden="hidden"
        @show="hidden = false"
        @settings="$emit('settings')"
      />
    </SplitterPanel>
  </Splitter>
</template>
