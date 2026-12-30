<script setup lang="ts">
import { computed, ref } from 'vue'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'
import { IconEye, IconEyeOff, IconTable } from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import { useCanvasNavigation } from '../composables/useCanvasNavigation'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
const visible = defineModel<boolean>({ required: true })
const query = ref('')
const diagram = useDiagramStore(),
  schema = useSchemaStore(),
  selection = useSelectionStore()
const { layout } = useWorkspaceSession()
const { focusTable } = useCanvasNavigation()
const results = computed(() =>
  schema.snapshot.tables.filter((t) =>
    t.name.toLowerCase().includes(query.value.trim().toLowerCase()),
  ),
)
function hide(ids: string[]) {
  layout.cancel()
  diagram.hidden = ids
  selection.selected = ''
}
function toggle(id: string) {
  if (diagram.excluded.has(id)) hide(diagram.hidden.filter((key) => key !== id))
  else hide([...diagram.hidden, id])
}
function focus(id?: string) {
  if (!id) return
  if (diagram.excluded.has(id)) toggle(id)
  selection.selected = id
  focusTable(id)
  visible.value = false
}
</script>
<template>
  <Dialog
    v-model:visible="visible"
    modal
    header="Tables"
    class="w-[min(94vw,26rem)]"
    @hide="query = ''"
  >
    <InputText
      v-model="query"
      autofocus
      fluid
      placeholder="Search tables"
      aria-label="Search tables"
      @keydown.enter.prevent="focus(results[0]?.id)"
    />
    <div class="my-2 flex items-center justify-between text-xs text-muted">
      <span>{{ results.length }} matches · {{ diagram.hidden.length }} hidden</span>
      <Button
        text
        size="small"
        label="Show all"
        :disabled="!diagram.hidden.length"
        @click="hide([])"
      />
    </div>
    <div class="max-h-[48dvh] overflow-auto">
      <div
        v-for="table in results"
        :key="table.id"
        class="flex items-center gap-2 rounded-lg px-2 hover:bg-emphasis"
      >
        <button
          class="flex min-w-0 flex-1 items-center gap-2 py-2.5 text-sm"
          :class="{ 'text-muted': diagram.excluded.has(table.id) }"
          @click="focus(table.id)"
        >
          <IconTable :size="17" /><span class="truncate">{{ table.name }}</span>
        </button>
        <AppIconButton
          :label="(diagram.excluded.has(table.id) ? 'Show ' : 'Hide ') + table.name"
          :icon="diagram.excluded.has(table.id) ? IconEyeOff : IconEye"
          @click="toggle(table.id)"
        />
      </div>
      <p v-if="!results.length" class="p-4 text-center text-muted">No matching tables</p>
    </div>
  </Dialog>
</template>
