<script setup lang="ts">
import { ref, computed } from 'vue'
import Menu from 'primevue/menu'
import Button from 'primevue/button'
import {
  IconUpload,
  IconDownload,
  IconChevronDown,
  IconFileCode,
  IconPhoto,
} from '@tabler/icons-vue'
import { useProjectImport } from '../composables/useProjectImport'
import { useProjectExport } from '../composables/useProjectExport'
import { useEditorStore } from '@/features/editor/stores/editor'
import { useDiagramStore } from '@/features/diagram/stores/diagram'
const menu = ref<InstanceType<typeof Menu>>()
const input = ref<HTMLInputElement>()
const editor = useEditorStore(),
  diagram = useDiagramStore()
const importFile = useProjectImport()
const { png, dbml } = useProjectExport()
const actions = computed(() => [
  { label: 'DBML source', glyph: IconFileCode, command: dbml },
  {
    label: 'PNG image',
    glyph: IconPhoto,
    command: png,
    disabled: !diagram.boxes.length || editor.parsing,
  },
])
function choose() {
  const file = input.value?.files?.[0]
  if (!file) return
  input.value!.value = ''
  void importFile(file)
}
</script>
<template>
  <input ref="input" hidden type="file" accept=".dbml,.txt" @change="choose" />
  <Button
    severity="secondary"
    outlined
    title="Import DBML"
    size="small"
    class="h-9 px-3 text-[13px] font-medium sm:mr-1"
    @click="input?.click()"
  >
    <IconUpload :size="17" /><span class="hidden sm:inline">Import</span>
  </Button>
  <Button
    size="small"
    class="h-9 px-3 text-[13px] font-semibold"
    aria-label="Export"
    aria-haspopup="menu"
    @click="menu?.toggle($event)"
  >
    <IconDownload :size="17" />Export<IconChevronDown :size="14" />
  </Button>
  <Menu ref="menu" popup :model="actions">
    <template #itemicon="{ item }"><component :is="item.glyph" :size="17" /></template>
  </Menu>
</template>
