<script setup lang="ts">
import Dialog from 'primevue/dialog'
import { formatForDisplay } from '@tanstack/hotkeys'
import { shortcuts } from '../composables/useCanvasShortcuts'
const visible = defineModel<boolean>({ required: true })
const editor = [
  ['Mod+D', 'Select next match'],
  ['Mod+Shift+L', 'Select all matches'],
  ['Mod+L', 'Select line'],
  ['Mod+/', 'Toggle comment'],
  ['Mod+F', 'Find'],
  ['Mod+Space', 'Snippets'],
  ['Mod+S', 'Save project'],
] as const
const sections = [
  { title: 'Canvas', rows: shortcuts.map(([, key, label]) => [label, formatForDisplay(key)]) },
  {
    title: 'Mouse and trackpad',
    rows: [
      ['Pan', 'Scroll / Space + drag'],
      ['Horizontal pan', 'Shift + scroll'],
      ['Zoom at pointer', 'Ctrl + scroll'],
      ['Toggle selection', 'Shift or Ctrl/Cmd + click'],
      ['Bypass snapping', 'Alt + drag'],
      ['Move group', 'Drag group header'],
      ['Box selection', 'Drag empty space'],
      ['Select declaration', 'Double-click column'],
      ['Add cursor', 'Alt + click'],
    ],
  },
  { title: 'DBML editor', rows: editor.map(([key, label]) => [label, formatForDisplay(key)]) },
]
</script>
<template>
  <Dialog v-model:visible="visible" modal header="Keyboard shortcuts" class="w-[min(94vw,42rem)]">
    <div class="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      <section
        v-for="section in sections"
        :key="section.title"
        :class="{ 'row-span-2': section.title === 'Canvas' }"
      >
        <h3 class="mb-2 text-sm font-semibold text-primary">{{ section.title }}</h3>
        <div
          v-for="[label, key] in section.rows"
          :key="label"
          class="flex items-center justify-between gap-2 py-1 text-[13px]"
        >
          {{ label
          }}<kbd class="rounded border border-line bg-workspace px-1.5 py-0.5 text-xs">{{
            key
          }}</kbd>
        </div>
      </section>
    </div>
  </Dialog>
</template>
