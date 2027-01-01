<script setup lang="ts">
import { computed, ref } from 'vue'
import Menu from 'primevue/menu'
import {
  IconMagnet,
  IconDots,
  IconPin,
  IconPinnedOff,
  IconNote,
  IconBoxMultiple,
  IconRoute,
  IconGridDots,
  IconMap,
  IconTags,
} from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useNavigation } from '@/features/editor/composables/useEditorNavigation'
import { useSchemaStore } from '@/features/editor/stores/schema'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useSelectionStore } from '../stores/selection'
import { useDiagramStore } from '../stores/diagram'
import { useViewportStore } from '../stores/viewport'
import { useDiagramCommands } from '../composables/useDiagramCommands'
import { useSelectionActions } from '../composables/useSelectionActions'
import { shortcuts } from '../composables/useCanvasShortcuts'
import { annotationSnippet } from '@/features/editor/languages/dbml/snippets'
const emit = defineEmits<{ focus: [] }>()
const selection = useSelectionStore(),
  diagram = useDiagramStore(),
  settings = useSettingsStore(),
  viewport = useViewportStore()
const schema = useSchemaStore()
const navigation = useNavigation(),
  { pinned } = useSelectionActions()
const commands = useDiagramCommands()
const menu = ref<InstanceType<typeof Menu>>()
const keys = new Map<string, string>(shortcuts.map(([id, key]) => [id, key]))
function tool(
  id: keyof typeof commands,
  label: string,
  glyph: typeof IconPin,
  active: boolean,
  disabled = false,
) {
  return {
    label,
    shortcut: keys.get(id),
    glyph,
    active,
    disabled,
    command: () => {
      commands[id]()
      emit('focus')
    },
  }
}
const tools = computed(() => [
  tool(
    'pin',
    pinned.value ? 'Unpin selection' : 'Pin selection',
    pinned.value ? IconPinnedOff : IconPin,
    pinned.value,
    !selection.ids.length,
  ),
  tool('notes', 'Sticky notes', IconNote, diagram.showNotes),
  tool('groups', 'Table groups', IconBoxMultiple, diagram.showGroups),
  tool('highlight', 'Highlight relationships', IconRoute, settings.highlight),
  tool('snap', 'Snap to objects', IconMagnet, settings.snap),
  tool('grid', 'Toggle grid', IconGridDots, viewport.grid),
  tool('labels', 'Relationship labels', IconTags, viewport.labels),
  tool('minimap', 'Toggle minimap', IconMap, viewport.mini),
])
const visible = computed(() =>
  Math.min(tools.value.length, Math.max(0, Math.floor((viewport.size.width - 425) / 32))),
)
function insert(group: boolean) {
  const ids = selection.ids.filter((id) => diagram.positions[id])
  if (group) diagram.showGroups = true
  else diagram.showNotes = true
  const existing = group ? schema.snapshot.groups : schema.snapshot.notes
  navigation.send(
    annotationSnippet(
      group,
      ids,
      existing.map((item) => item.name),
    ),
  )
}
const items = computed(() => [
  ...tools.value.slice(visible.value),
  tool(
    'collapse',
    'Collapse or expand',
    IconBoxMultiple,
    false,
    !selection.ids.some((id) => diagram.points[id]),
  ),
  { separator: true },
  { label: 'Insert note', glyph: IconNote, command: () => insert(false) },
  { label: 'Insert table group', glyph: IconBoxMultiple, command: () => insert(true) },
])
</script>
<template>
  <AppIconButton
    v-for="item in tools.slice(0, visible)"
    :key="item.label"
    :label="item.label"
    :shortcut="item.shortcut"
    :disabled="item.disabled"
    :icon="item.glyph"
    :active="item.active"
    @click="item.command"
  />
  <AppIconButton
    label="More diagram tools"
    aria-haspopup="menu"
    :icon="IconDots"
    @click="menu?.toggle($event)"
  />
  <Menu ref="menu" popup :model="items">
    <template #item="{ item, props }"
      ><a v-bind="props.action" class="text-sm" :class="{ 'text-primary': item.active }"
        ><component :is="item.glyph" :size="16" />{{ item.label
        }}<kbd class="ml-auto text-muted">{{ item.shortcut }}</kbd></a
      ></template
    >
  </Menu>
</template>
