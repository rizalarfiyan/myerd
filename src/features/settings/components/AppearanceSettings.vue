<script setup lang="ts">
import Select from 'primevue/select'
import { themes } from '@/features/editor/themes/catalog'
const draft = defineModel<Record<keyof typeof themes, string>>({ required: true })
const labels = {
  appearance: 'Editor appearance',
  darkPreset: 'Dark preset',
  lightPreset: 'Light preset',
}
</script>
<template>
  <template v-for="(label, id) of labels" :key="id">
    <label :for="id">{{ label }}</label>
    <Select
      :aria-label="label"
      :input-id="id"
      v-model="draft[id]"
      :options="themes[id]"
      size="small"
    />
  </template>
</template>
