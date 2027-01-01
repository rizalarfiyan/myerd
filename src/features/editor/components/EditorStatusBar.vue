<script setup lang="ts">
import { IconCircleCheck } from '@tabler/icons-vue'
import ProgressSpinner from 'primevue/progressspinner'
import AppStatusBar from '@/components/layout/AppStatusBar.vue'
import { useEditorStore } from '../stores/editor'
const editor = useEditorStore()
</script>
<template>
  <AppStatusBar>
    <span v-if="editor.spinner" class="flex items-center gap-2"
      ><ProgressSpinner class="size-4" />Parsing…</span
    >
    <span v-else-if="editor.parsing">Editing…</span>
    <span v-else-if="editor.error" class="text-red-500">Invalid DBML</span>
    <span v-else class="flex items-center gap-1.5 text-primary"
      ><IconCircleCheck :size="15" />Valid DBML</span
    >
    <span class="ml-auto"
      >Ln {{ editor.line }}, Col {{ editor.column
      }}<span v-if="editor.selected"> · {{ editor.selected }} selected</span></span
    >
    <span class="hidden border-l border-line pl-3 xl:block">DBML</span>
  </AppStatusBar>
</template>
