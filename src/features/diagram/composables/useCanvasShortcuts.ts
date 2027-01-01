import { useHotkey } from '@tanstack/vue-hotkeys'
import type { Ref } from 'vue'
import { useSelectionStore } from '../stores/selection'
import { useViewportStore } from '../stores/viewport'
import { useCanvasNavigation } from './useCanvasNavigation'

export const shortcuts = [
  ['fit', 'F', 'Fit diagram'],
  ['reset', '0', 'Reset zoom'],
  ['zoomIn', '+', 'Zoom in'],
  ['zoomOut', '-', 'Zoom out'],
  ['left', 'ArrowLeft', 'Pan left'],
  ['right', 'ArrowRight', 'Pan right'],
  ['up', 'ArrowUp', 'Pan up'],
  ['down', 'ArrowDown', 'Pan down'],
  ['clear', 'Escape', 'Clear selection'],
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
  const selection = useSelectionStore()
  const viewport = useViewportStore()
  const { zoomBy, fitAll, pan } = useCanvasNavigation()
  const actions = {
    fit: fitAll,
    reset: () => zoomBy(1 / viewport.view.scale),
    zoomIn: () => zoomBy(1.15),
    zoomOut: () => zoomBy(1 / 1.15),
    left: () => pan(-48, 0),
    right: () => pan(48, 0),
    up: () => pan(0, -48),
    down: () => pan(0, 48),
    clear: () => {
      selection.selected = ''
      selection.column = ''
    },
    grid: () => viewport.toggle('grid'),
    minimap: () => viewport.toggle('mini'),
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
