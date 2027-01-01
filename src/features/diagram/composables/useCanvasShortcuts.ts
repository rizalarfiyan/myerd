import { useDiagramCommands } from './useDiagramCommands'
import { useHotkey } from '@tanstack/vue-hotkeys'
import type { Ref } from 'vue'

export const shortcuts = [
  ['select', 'V', 'Select'],
  ['pan', 'H', 'Pan mode'],
  ['layout', 'A', 'Auto layout'],
  ['pin', 'P', 'Pin or unpin'],
  ['collapse', 'C', 'Collapse or expand'],
  ['notes', 'N', 'Toggle notes'],
  ['groups', 'B', 'Toggle groups'],
  ['highlight', 'R', 'Highlight relationships'],
  ['labels', 'L', 'Relationship labels'],
  ['all', 'Mod+A', 'Select all'],
  ['fit', 'F', 'Fit diagram'],
  ['reset', '0', 'Reset zoom'],
  ['zoomIn', '+', 'Zoom in'],
  ['zoomOut', '-', 'Zoom out'],
  ['left', 'ArrowLeft', 'Pan left'],
  ['right', 'ArrowRight', 'Pan right'],
  ['up', 'ArrowUp', 'Pan up'],
  ['down', 'ArrowDown', 'Pan down'],
  ['clear', 'Escape', 'Clear selection'],
  ['snap', 'S', 'Snap to objects'],
  ['grid', 'G', 'Toggle grid'],
  ['minimap', 'M', 'Toggle minimap'],
  ['search', 'Mod+Shift+F', 'Search tables or columns'],
  ['help', '?', 'Keyboard shortcuts'],
] as const
export function useCanvasShortcuts(
  target: Ref<HTMLElement | undefined>,
  space: Ref<boolean>,
  emit: (name: 'search' | 'help') => void,
) {
  const actions = {
    ...useDiagramCommands(),
    search: () => emit('search'),
    help: () => emit('help'),
  }
  const options = { target, preventDefault: true, stopPropagation: false }
  for (const [action, key] of shortcuts) useHotkey(key, actions[action], options)
  useHotkey('=', actions.zoomIn, options)
  useHotkey(
    'Space',
    () => {
      space.value = true
    },
    options,
  )
}
