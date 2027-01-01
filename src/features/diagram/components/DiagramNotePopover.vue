<script setup lang="ts">
import { ref, watch } from 'vue'
import Popover from 'primevue/popover'
import type { HoverNote } from '../composables/useDiagramHover'
const props = defineProps<{ note?: HoverNote }>()
defineEmits<{ keep: []; leave: [] }>()
const target = ref<HTMLElement>()
const popover = ref<InstanceType<typeof Popover>>()
watch(
  () => props.note,
  (n, old) => {
    if (!n) return popover.value?.hide()
    if (!target.value) return
    popover.value?.show(new Event('show'), target.value)
    if (old) popover.value?.alignOverlay()
  },
  { flush: 'post' },
)
</script>
<template>
  <span
    ref="target"
    class="pointer-events-none absolute size-px"
    :style="{ left: (note?.x ?? 0) + 'px', top: (note?.y ?? 0) + 'px' }"
  />
  <Popover
    ref="popover"
    :dismissable="false"
    :aria-label="note?.title"
    :pt="{ root: { onPointerenter: () => $emit('keep'), onPointerleave: () => $emit('leave') } }"
    class="max-w-[min(90vw,22rem)]"
  >
    <div v-if="note" class="grid max-h-[min(48vh,22rem)] gap-2 overflow-auto text-sm wrap-anywhere">
      <strong>{{ note.title }}</strong>
      <div v-if="note.column" class="flex flex-wrap gap-2 text-xs text-muted">
        <span>{{ note.column.type }}</span><span v-if="note.column.pk">PK</span
        ><span v-if="note.column.fk">FK</span>
        <span v-if="note.column.required">NOT NULL</span
        ><span v-else-if="note.column.required === false">NULL</span>
      </div>
      <div v-if="note.enumeration">
        <strong>Enum values</strong>
        <ul>
          <li v-for="value in note.enumeration.values" :key="value.name">
            {{ value.name }} <span class="text-muted">{{ value.note }}</span>
          </li>
        </ul>
      </div>
      <p v-if="note.text" class="whitespace-pre-wrap">{{ note.text }}</p>
    </div>
  </Popover>
</template>
