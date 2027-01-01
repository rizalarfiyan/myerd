import { ref, watch, computed, type Ref } from 'vue'
import { diagramFields, editorFields, generalFields, useSettingsStore } from '../stores/settings'
import { useDiagramStore } from '@/features/diagram/stores/diagram'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
export function useSettingsDraft(visible: Ref<boolean>, layoutTab: () => boolean) {
  const settings = useSettingsStore()
  const diagram = useDiagramStore()
  const { layout } = useWorkspaceSession()
  const layoutFields = [
    { id: 'spacing', label: 'Node spacing (px)', min: 12, max: 500 },
    { id: 'gap', label: 'Layer spacing (px)', min: 32, max: 600 },
    { id: 'padding', label: 'Padding (px)', min: 0, max: 300 },
  ] as const

  const tab = ref('General')
  const sections = [
    { title: 'General', fields: generalFields, toggles: [{ id: 'dark', label: 'Dark theme' }] },
    {
      title: 'Editor',
      fields: editorFields,
      toggles: [
        { id: 'wrap', label: 'Word wrap' },
        { id: 'lineNumbers', label: 'Line numbers' },
      ],
    },
    { title: 'Appearance', fields: [], toggles: [] },
    {
      title: 'Highlighting',
      fields: [],
      toggles: [
        { id: 'tags', label: 'TODO highlighting' },
        { id: 'highlight', label: 'Highlight relationships' },
        { id: 'animate', label: 'Animate relationships' },
      ],
    },
    {
      title: 'Diagram',
      fields: diagramFields,
      toggles: [
        { id: 'snap', label: 'Snap to objects' },
        { id: 'guides', label: 'Alignment guides' },
        { id: 'snapGrid', label: 'Snap to grid' },
        { id: 'metadata', label: 'Column indicators' },
        { id: 'showNotes', label: 'Sticky notes' },
        { id: 'showGroups', label: 'Group frames' },
      ],
    },
    { title: 'Layout', fields: layoutFields, toggles: [] },
  ] as const
  const fields = [...layoutFields, ...editorFields, ...generalFields, ...diagramFields]
  function values() {
    return {
      ...diagram.options,
      ...settings.$state,
      showNotes: diagram.showNotes,
      showGroups: diagram.showGroups,
    }
  }
  const draft = ref(values())
  watch(visible, () => {
    tab.value = layoutTab() ? 'Layout' : 'General'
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
    const { direction, spacing, gap, padding, showNotes, showGroups, ...prefs } = draft.value
    if (
      direction !== diagram.options.direction ||
      spacing !== diagram.options.spacing ||
      gap !== diagram.options.gap ||
      padding !== diagram.options.padding ||
      prefs.metadata !== settings.metadata
    )
      layout.cancel()
    diagram.showNotes = showNotes
    diagram.showGroups = showGroups
    diagram.options = { direction, spacing, gap, padding }
    settings.$patch(prefs)
    visible.value = false
  }
  return { sections, tab, draft, apply, valid }
}
