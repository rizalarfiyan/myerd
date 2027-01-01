<script setup lang="ts">
import { ref, onMounted } from 'vue'
import Popover from 'primevue/popover'
import type { HoverNote } from '../composables/useDiagramHover'
const props = defineProps<{ note: HoverNote }>()
const target = ref<HTMLElement>()
const popover = ref<InstanceType<typeof Popover>>()
onMounted(() => popover.value?.show(new Event('show'), target.value))
</script>
<template>
  <span
    ref="target"
    class="pointer-events-none absolute size-px"
    :style="{ left: props.note.x + 'px', top: props.note.y + 'px' }"
  />
  <Popover
    ref="popover"
    :focus-on-show="false"
    class="pointer-events-none max-w-[min(90vw,22rem)]"
    :aria-label="note.title"
  >
    <div class="grid gap-1 text-sm wrap-anywhere">
      <strong>{{ note.title }}</strong>
      <p class="whitespace-pre-wrap">{{ note.text }}</p>
    </div>
  </Popover>
</template>
