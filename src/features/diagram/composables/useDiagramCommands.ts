import { useSelectionActions } from './useSelectionActions'
import { useArrangeRequest } from './useArrangeRequest'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useDiagramStore } from '../stores/diagram'
import { useSelectionStore } from '../stores/selection'
import { useViewportStore } from '../stores/viewport'
import { useCanvasNavigation } from './useCanvasNavigation'
export function useDiagramCommands() {
  const selection = useSelectionStore()
  const viewport = useViewportStore()
  const { zoomBy, fitAll, pan } = useCanvasNavigation()
  const tools = useSelectionActions(),
    diagram = useDiagramStore(),
    settings = useSettingsStore(),
    arrange = useArrangeRequest()
  return {
    select: () => (selection.pan = false),
    pan: () => (selection.pan = true),
    layout: () => arrange.request(),
    pin: tools.pin,
    collapse: () => tools.collapse(),
    all: tools.all,
    notes: () => (diagram.showNotes = !diagram.showNotes),
    groups: () => (diagram.showGroups = !diagram.showGroups),
    highlight: () => (settings.highlight = !settings.highlight),
    labels: () => viewport.toggle('labels'),
    fit: fitAll,
    reset: () => zoomBy(1 / viewport.view.scale),
    zoomIn: () => zoomBy(1.15),
    zoomOut: () => zoomBy(1 / 1.15),
    left: () => pan(-48, 0),
    right: () => pan(48, 0),
    up: () => pan(0, -48),
    down: () => pan(0, 48),
    clear: () => {
      selection.choose()
    },
    snap: () => (settings.snap = !settings.snap),
    grid: () => viewport.toggle('grid'),
    minimap: () => viewport.toggle('mini'),
  }
}
