<script setup lang="ts">
import Select from 'primevue/select'
import ThemePreview from './ThemePreview.vue'
import { themes } from '@/features/editor/themes/catalog'
const draft = defineModel<Record<keyof typeof themes, string> & { tags: boolean }>({
  required: true,
})
const labels = { darkPreset: 'Dark preset', lightPreset: 'Light preset' }
</script>
<template>
  <label for="appearance">Editor appearance</label>
  <Select
    input-id="appearance"
    aria-label="Editor appearance"
    v-model="draft.appearance"
    :options="themes.appearance"
    size="small"
  />
  <div class="col-span-2 grid gap-4 sm:grid-cols-2">
    <div v-for="(label, id) in labels" :key="id" class="grid min-w-0 gap-2">
      <label :for="id" class="text-sm font-medium">{{ label }}</label>
      <Select
        :aria-label="label"
        :input-id="id"
        v-model="draft[id]"
        :options="themes[id]"
        size="small"
      />
      <ThemePreview :name="draft[id]" :tags="draft.tags" />
    </div>
  </div>
</template>
