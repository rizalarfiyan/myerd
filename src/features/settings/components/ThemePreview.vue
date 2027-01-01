<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '@/features/editor/themes/catalog'
import { presetData } from '@/features/editor/themes/palette'
const props = defineProps<{ name: string; tags: boolean }>()
const preset = computed(() => presetData(keyOf(props.name)))
const colors = computed(() => preset.value.colors)
const ink = computed(() =>
  Object.fromEntries(preset.value.rules.map((r) => [r.token, '#' + r.foreground])),
)
const sample = [
  [
    ['keyword', 'Table '],
    ['entity', 'users '],
    ['delimiter', '{'],
  ],
  [
    ['', '  id '],
    ['type', 'int '],
    ['delimiter', '['],
    ['constraint', 'pk'],
    ['delimiter', ']'],
  ],
  [
    ['', '  name '],
    ['type', 'varchar'],
  ],
  [
    ['comment', '  // '],
    ['task.todo', 'TODO'],
    ['comment', ' add email'],
  ],
  [['delimiter', '}']],
] as const
</script>
<template>
  <div
    class="rounded-lg border border-line py-3 font-mono text-xs leading-6 overflow-x-auto"
    :aria-label="name + ' preview'"
    :style="{ background: colors['editor.background'], color: colors['editor.foreground'] }"
  >
    <div
      v-for="(line, i) in sample"
      :key="i"
      class="whitespace-pre px-3"
      :style="{ background: i === 1 ? colors['editor.lineHighlightBackground'] : undefined }"
    >
      <span class="mr-4" :style="{ color: colors['editorLineNumber.foreground'] }">{{ i + 1 }}</span
      ><span
        v-for="([token, text], j) in line"
        :key="j"
        :class="{ 'font-bold': tags && token === 'task.todo' }"
        :style="{
          color: ink[!tags && token === 'task.todo' ? 'comment' : token],
          background: token === 'entity' ? colors['editor.selectionBackground'] : undefined,
        }"
        >{{ text }}</span
      >
    </div>
  </div>
</template>
