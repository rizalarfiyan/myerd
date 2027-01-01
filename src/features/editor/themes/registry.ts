import { defineTheme, setTheme } from '../config/runtime.js'
import type { editor } from 'monaco-editor-core/esm/vs/editor/editor.api'
import { presetData } from './palette'
const defined = new Set<string>()
export function definePreset(name: string) {
  if (defined.has(name)) return
  const { dark, colors, rules } = presetData(name)
  let base: editor.BuiltinTheme = 'vs'
  if (dark) base = 'vs-dark'
  if (name.startsWith('high-contrast')) {
    base = dark ? 'hc-black' : 'hc-light'
  }
  defineTheme(name, {
    base,
    inherit: true,
    colors,
    rules,
  })
  defined.add(name)
}
export function applyTheme(name: string) {
  definePreset(name)
  setTheme(name)
}
