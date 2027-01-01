<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePopoverAnchor } from '../composables/usePopoverAnchor'
import { onKeyStroke } from '@vueuse/core'
import { IconColumns, IconBoxMultiple, IconNotes } from '@tabler/icons-vue'
import Tag from 'primevue/tag'
import type { HoverNote } from '../composables/useDiagramHover'
const props = defineProps<{ note: HoverNote; canvas: HTMLElement }>()
const emit = defineEmits<{ keep: []; leave: []; dismiss: [] }>()
const panel = ref<HTMLElement>(),
  tip = ref<HTMLElement>()
const constraints = computed(() => {
  const c = props.note.column
  if (!c) return []
  const tags = [c.pk && 'PK', c.fk && 'FK', c.unique && 'UNIQUE', c.increment && 'AUTO']
  if (c.required !== undefined) tags.push(c.required ? 'NOT NULL' : 'NULL')
  return tags.filter((s): s is string => !!s)
})
onKeyStroke('Escape', () => emit('dismiss'))
usePopoverAnchor(props, panel, tip)
</script>
<template>
  <Teleport to="body">
    <aside
      ref="panel"
      role="tooltip"
      :aria-label="note.title"
      class="fixed invisible left-0 top-0 z-[1100] w-max min-w-48 max-w-[min(90vw,22rem)] rounded-xl border border-line bg-panel shadow-xl"
      @pointerenter="emit('keep')"
      @pointerleave="emit('leave')"
    >
      <span
        ref="tip"
        aria-hidden="true"
        class="absolute size-[11px] rotate-45 bg-panel border-line data-[side=right]:border-b data-[side=right]:border-l data-[side=left]:border-r data-[side=left]:border-t data-[side=bottom]:border-l data-[side=bottom]:border-t data-[side=top]:border-r data-[side=top]:border-b"
      />
      <div
        class="relative grid max-h-[min(45vh,22rem)] gap-3 overflow-auto p-3.5 text-sm wrap-anywhere"
      >
        <div class="flex items-center gap-2 font-semibold">
          <component
            :is="note.column ? IconColumns : IconBoxMultiple"
            :size="17"
            class="text-primary"
          />{{ note.title }}
        </div>
        <div v-if="note.column" class="flex items-center flex-wrap gap-1.5">
          <code class="text-xs font-semibold text-primary mr-1">{{ note.column.type }}</code>
          <Tag
            v-for="tag in constraints"
            :key="tag"
            severity="secondary"
            class="text-[10px] px-1.5 py-0.5"
            :value="tag"
          />
        </div>
        <div v-if="note.enumeration" class="border-t border-line pt-2">
          <strong class="text-xs text-muted">Enum values</strong>
          <ul class="grid gap-1.5 mt-1.5">
            <li
              v-for="value in note.enumeration.values"
              :key="value.name"
              class="flex flex-wrap items-baseline gap-x-2 text-xs"
            >
              <code class="rounded bg-workspace px-1.5 py-1">{{ value.name }}</code
              ><span class="text-muted">{{ value.note }}</span>
            </li>
          </ul>
        </div>
        <div v-if="note.text" class="border-t border-line pt-2.5 flex gap-2 text-[13px] leading-5">
          <IconNotes :size="15" class="mt-0.5 text-muted" />
          <p class="whitespace-pre-wrap">{{ note.text }}</p>
        </div>
      </div>
    </aside>
  </Teleport>
</template>
