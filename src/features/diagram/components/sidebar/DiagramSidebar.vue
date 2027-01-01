<script setup lang="ts">
import { watch, nextTick, onMounted, ref } from 'vue'
import { useVirtualList } from '@vueuse/core'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { IconX, IconSearch } from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useDiagramStore } from '../../stores/diagram'
import { useDiagramSearch } from '../../composables/useDiagramSearch'
import SearchFilters from './SearchFilters.vue'
import SearchRow from './SearchRow.vue'
const emit = defineEmits<{ close: [] }>()
const diagram = useDiagramStore()
const { query, scope, grouping, rows, matches, current, expand, toggle, showAll, step, focus } =
  useDiagramSearch()
const { list, containerProps, wrapperProps, scrollTo } = useVirtualList(rows, {
  itemHeight: 36,
  overscan: 6,
})
const panel = ref<HTMLElement>()
function focusInput() {
  panel.value?.querySelector('input')?.focus()
}
defineExpose({ focusInput })
onMounted(focusInput)
watch([query, scope, grouping], () => nextTick(() => scrollTo(0)))
function reveal(row = current.value) {
  if (!row) return
  focus(row)
  if (panel.value && getComputedStyle(panel.value).position === 'absolute') emit('close')
}
function move(delta: number) {
  step(delta)
  if (current.value) scrollTo(Math.max(0, rows.value.indexOf(current.value) - 2))
}
</script>
<template>
  <aside
    ref="panel"
    aria-label="Table explorer"
    class="absolute inset-y-0 right-0 z-20 flex w-[min(19rem,100%)] shrink-0 flex-col border-l border-line bg-panel shadow-lg @[780px]:static @[780px]:shadow-none"
    @keydown.esc.stop="$emit('close')"
  >
    <div class="grid gap-3 border-b border-line p-4">
      <div class="flex items-center justify-between">
        <h2 class="flex items-center gap-2 text-sm font-semibold">
          <IconSearch :size="17" />Table explorer
        </h2>
        <AppIconButton label="Close search" :icon="IconX" @click="$emit('close')" />
      </div>
      <InputText
        v-model="query"
        type="search"
        size="small"
        fluid
        placeholder="Search tables or columns"
        aria-label="Search tables or columns"
        @keydown.enter.prevent="reveal()"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
      />
      <SearchFilters v-model:scope="scope" v-model:grouping="grouping" />
    </div>
    <div class="flex items-center justify-between px-4 py-1 text-xs text-muted">
      <span>{{ matches.length }} matches · {{ diagram.hidden.length }} hidden</span>
      <Button
        text
        size="small"
        label="Show all"
        :disabled="!diagram.hidden.length"
        @click="showAll"
      />
    </div>
    <p v-if="!rows.length" class="p-4 text-center text-sm text-muted">No matches</p>
    <div v-bind="containerProps" class="min-h-0 flex-1 px-2">
      <div v-bind="wrapperProps">
        <SearchRow
          v-for="{ data } in list"
          :key="data.key"
          :row="data"
          :active="data.key === current?.key"
          :query="query"
          @toggle="toggle(data.ids)"
          @expand="expand(data.key)"
          @select="reveal(data)"
        />
      </div>
    </div>
  </aside>
</template>
