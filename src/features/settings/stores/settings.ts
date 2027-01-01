import { themes } from '@/features/editor/themes/catalog'
import { defineStore } from 'pinia'

const defaults = {
  appearance: 'Follow application',
  darkPreset: 'MyERD Dark',
  lightPreset: 'MyERD Light',
  tags: true,
  highlight: true,
  animate: true,
  metadata: true,
  snap: true,
  guides: true,
  snapGrid: false,
  tolerance: 5,
  groupPadding: 16,
  dark: true,
  delay: 350,
  limit: 5,
  fontSize: 13,
  tabSize: 2,
  wrap: false,
  lineNumbers: true,
  scrollSpeed: 100,
}
export const useSettingsStore = defineStore('settings', { state: () => ({ ...defaults }) })
export const editorFields = [
  { id: 'fontSize', label: 'Font size (px)', min: 10, max: 28 },
  { id: 'tabSize', label: 'Tab width', min: 1, max: 8 },
  { id: 'delay', label: 'Parsing delay (ms)', min: 300, max: 500 },
] as const
export const generalFields = [
  { id: 'limit', label: 'Import limit (MB)', min: 1, max: 50 },
  { id: 'scrollSpeed', label: 'Scroll speed (%)', min: 25, max: 300 },
] as const

export const diagramFields = [
  { id: 'tolerance', label: 'Snap tolerance (px)', min: 1, max: 20 },
  { id: 'groupPadding', label: 'Group padding (px)', min: 6, max: 100 },
] as const
export function preferences(saved: Record<string, unknown>) {
  const values = { ...defaults }
  for (const id of ['appearance', 'darkPreset', 'lightPreset'] as const) {
    const v = saved[id]
    if (typeof v === 'string' && themes[id].includes(v)) values[id] = v
  }
  for (const id of [
    'dark',
    'wrap',
    'lineNumbers',
    'tags',
    'highlight',
    'animate',
    'snap',
    'guides',
    'snapGrid',
    'metadata',
  ] as const) {
    const value = saved[id]
    if (typeof value === 'boolean') values[id] = value
  }
  for (const { id, min, max } of [...editorFields, ...generalFields, ...diagramFields]) {
    const value = saved[id]
    if (typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max)
      values[id] = value
  }
  return values
}
