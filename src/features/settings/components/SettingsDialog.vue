<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useSettingsStore } from '../stores/settings'
import { useDiagramStore } from '@/features/diagram/stores/diagram'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
import Dialog from 'primevue/dialog'
import Select from 'primevue/select'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'

const visible = defineModel<boolean>({ required: true })
const settings = useSettingsStore()
const diagram = useDiagramStore()
const { layout } = useWorkspaceSession()
const fields = [
  { id: 'spacing', label: 'Node spacing (px)', min: 12, max: 500 },
  { id: 'gap', label: 'Layer spacing (px)', min: 32, max: 600 },
  { id: 'padding', label: 'Padding (px)', min: 0, max: 300 },
  { id: 'delay', label: 'Parsing delay (ms)', min: 300, max: 500 },
  { id: 'limit', label: 'Import limit (MB)', min: 1, max: 50 },
] as const
function values() {
  return { ...diagram.options, delay: settings.delay, limit: settings.limit }
}
const draft = ref(values())
watch(visible, () => {
  draft.value = values()
})
const valid = computed(() =>
  fields.every(
    ({ id, min, max }) =>
      Number.isInteger(draft.value[id]) && draft.value[id] >= min && draft.value[id] <= max,
  ),
)
function apply() {
  if (!valid.value) return
  const { limit, delay, ...options } = draft.value
  layout.cancel()
  diagram.options = options
  settings.$patch({ limit, delay })
  visible.value = false
}
</script>
<template>
  <Dialog v-model:visible="visible" modal header="Settings" class="w-[min(95vw,27rem)]">
    <form @submit.prevent="apply" class="grid grid-cols-[1fr_8rem] items-center gap-4">
      <label for="direction">Layout direction</label>
      <Select
        input-id="direction"
        v-model="draft.direction"
        :options="['RIGHT', 'DOWN', 'LEFT', 'UP']"
        size="small"
        aria-label="Layout direction"
      />
      <template v-for="field in fields" :key="field.id">
        <label :for="field.id">{{ field.label }}</label>
        <InputNumber
          :input-id="field.id"
          size="small"
          v-model="draft[field.id]"
          :min="field.min"
          :max="field.max"
          :use-grouping="false"
          fluid
        />
      </template>
      <p class="col-span-2 text-xs leading-relaxed text-muted">
        Use Auto layout to apply layout changes. Projects stay in this browser. Export DBML before
        clearing site data.
      </p>
      <div class="col-span-2 flex justify-end gap-2">
        <Button text severity="secondary" label="Cancel" @click="visible = false" />
        <Button type="submit" label="Save settings" :disabled="!valid" />
      </div>
    </form>
  </Dialog>
</template>
