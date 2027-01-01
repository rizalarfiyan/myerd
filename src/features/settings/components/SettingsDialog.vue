<script setup lang="ts">
import { useSettingsDraft } from '../composables/useSettingsDraft'
import ToggleSwitch from 'primevue/toggleswitch'
import Tabs from 'primevue/tabs'
import Tab from 'primevue/tab'
import TabList from 'primevue/tablist'
import TabPanel from 'primevue/tabpanel'
import TabPanels from 'primevue/tabpanels'
import AppearanceSettings from './AppearanceSettings.vue'
import Dialog from 'primevue/dialog'
import Select from 'primevue/select'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'

const visible = defineModel<boolean>({ required: true })
const props = defineProps<{ layoutTab: boolean }>()
const { sections, tab, draft, apply, valid } = useSettingsDraft(visible, () => props.layoutTab)
</script>
<template>
  <Dialog v-model:visible="visible" modal header="Settings" class="w-[min(96vw,41rem)]">
    <form @submit.prevent="apply">
      <Tabs v-model:value="tab" scrollable>
        <TabList
          ><Tab v-for="s in sections" :key="s.title" :value="s.title" class="px-3 text-sm">{{
            s.title
          }}</Tab></TabList
        >
        <TabPanels class="min-h-68">
          <TabPanel v-for="section in sections" :key="section.title" :value="section.title">
            <div class="grid grid-cols-[1fr_minmax(8rem,13rem)] items-center gap-4 pt-2">
              <AppearanceSettings v-if="section.title === 'Appearance'" v-model="draft" />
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
                <ToggleSwitch
                  :input-id="toggle.id"
                  v-model="draft[toggle.id]"
                  class="justify-self-end"
                />
              </template>
            </div> </TabPanel
        ></TabPanels>
      </Tabs>
      <div class="col-span-2 flex justify-end gap-2">
        <Button text severity="secondary" label="Cancel" @click="visible = false" />
        <Button type="submit" label="Save settings" :disabled="!valid" />
      </div>
    </form>
  </Dialog>
</template>
