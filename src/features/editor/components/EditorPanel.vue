<script setup lang="ts">
import { ref, defineAsyncComponent } from 'vue'
import Message from 'primevue/message'
import EditorToolbar from './EditorToolbar.vue'
import EditorStatusBar from './EditorStatusBar.vue'
import { useEditorStore } from '../stores/editor'
import { useProjectStore } from '@/features/projects/stores/project'
const MonacoEditor = defineAsyncComponent(() => import('./MonacoEditor.vue'))
const monaco = ref<InstanceType<typeof MonacoEditor>>()
const editor = useEditorStore()
const projects = useProjectStore()
defineEmits<{ hide: [] }>()
</script>
<template>
  <aside class="flex h-full min-h-0 flex-col bg-editor">
    <EditorToolbar @action="monaco?.action($event)" @hide="$emit('hide')" />
    <MonacoEditor v-if="projects.session" :key="projects.session" ref="monaco" />
    <Message severity="error" v-if="editor.error" class="max-h-32 overflow-auto">
      <button class="text-left text-xs wrap-anywhere" @click="monaco?.jump()">
        Line {{ editor.error.line }} · {{ editor.error.message }}
      </button>
    </Message>
    <EditorStatusBar />
  </aside>
</template>
