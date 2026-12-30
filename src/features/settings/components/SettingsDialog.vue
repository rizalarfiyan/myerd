<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import ToggleSwitch from 'primevue/toggleswitch'
import { editorFields, generalFields, useSettingsStore } from '../stores/settings'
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
const layoutFields = [
  { id: 'spacing', label: 'Node spacing (px)', min: 12, max: 500 },
  { id: 'gap', label: 'Layer spacing (px)', min: 32, max: 600 },
  { id: 'padding', label: 'Padding (px)', min: 0, max: 300 },
] as const
const sections = [
  { title: 'Layout', fields: layoutFields, toggles: [] },
  {
    title: 'Editor',
    fields: editorFields,
    toggles: [
      { id: 'wrap', label: 'Word wrap' },
      { id: 'lineNumbers', label: 'Line numbers' },
    ],
  },
  { title: 'General', fields: generalFields, toggles: [{ id: 'dark', label: 'Dark theme' }] },
] as const
const fields = [...layoutFields, ...editorFields, ...generalFields]
function values() {
  return { ...diagram.options, ...settings.$state }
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
  const { direction, spacing, gap, padding, ...prefs } = draft.value
  layout.cancel()
  diagram.options = { direction, spacing, gap, padding }
  settings.$patch(prefs)
  visible.value = false
}
</script>
<template>
  <Dialog v-model:visible="visible" modal header="Settings" class="w-[min(95vw,30rem)]">
    <form @submit.prevent="apply" class="grid grid-cols-[1fr_8rem] items-center gap-x-6 gap-y-3">
      <template v-for="section in sections" :key="section.title">
        <h3
          class="col-span-2 font-semibold text-primary not-first:border-t not-first:border-line not-first:pt-3"
        >
          {{ section.title }}
        </h3>
        <template v-if="section.title === 'Layout'">
          <label for="direction">Layout direction</label>
          <Select
            input-id="direction"
            v-model="draft.direction"
            :options="['RIGHT', 'DOWN', 'LEFT', 'UP']"
            size="small"
            aria-label="Layout direction"
          />
        </template>
        <template v-for="field in section.fields" :key="field.id">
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
        <template v-for="toggle in section.toggles" :key="toggle.id">
          <label :for="toggle.id">{{ toggle.label }}</label>
          <ToggleSwitch :input-id="toggle.id" v-model="draft[toggle.id]" class="justify-self-end" />
        </template>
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
