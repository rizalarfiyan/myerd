<script setup lang="ts">
import { computed } from 'vue'
const props = defineProps<{ text: string; query: string }>()
const parts = computed(() => {
  const term = props.query.trim()
  if (!term) return [props.text]
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return props.text.split(new RegExp('(' + escaped + ')', 'gi'))
})
</script>
<template>
  <span class="truncate" :title="text"
    ><template v-for="(part, i) in parts" :key="i"
      ><mark v-if="i % 2" class="rounded-sm bg-amber-200 text-slate-950">{{ part }}</mark
      ><template v-else>{{ part }}</template></template
    ></span
  >
</template>
