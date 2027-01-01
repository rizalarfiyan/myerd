import { defineTheme, setTheme } from '../config/runtime.js'
import type { editor } from 'monaco-editor-core/esm/vs/editor/editor.api'
import { night, day } from './presets/base'
import { tagRules } from '../plugins/todoHighlight'
import { themes, keyOf } from './catalog'
const palettes: Record<string, string[]> = {
  midnight: ['#091429', '#e4efff', '#152a4a', '#70cfff'],
  graphite: ['#232427', '#efefee', '#323337', '#ffce70'],
  paper: ['#f6f8fc', '#1d3143', '#e5eefc', '#325ad0'],
  ivory: ['#fff9ea', '#392c23', '#f7ebd3', '#a24f1c'],
  'high-contrast-dark': ['#000000', '#ffffff', '#222222', '#ffff00'],
  'high-contrast-light': ['#ffffff', '#000000', '#dddddd', '#0000af'],
}
const defined = new Set<string>()
export function definePreset(name: string) {
  if (defined.has(name)) return
  const dark = themes.darkPreset.some((t) => keyOf(t) === name)
  const preset = dark ? night : day
  const colors: Record<string, string> = { ...preset.colors }
  const palette = palettes[name]
  if (palette) {
    ;[
      'editor.background',
      'editor.foreground',
      'editor.lineHighlightBackground',
      'editorCursor.foreground',
    ].forEach((k, i) => (colors[k] = palette[i]!))
  }
  let base: editor.BuiltinTheme = 'vs'
  if (dark) base = 'vs-dark'
  if (name.startsWith('high-contrast')) {
    base = dark ? 'hc-black' : 'hc-light'
    colors['editorLineNumber.foreground'] = colors['editor.foreground']!
  }
  defineTheme(name, {
    base,
    inherit: true,
    colors,
    rules: [...preset.rules, ...tagRules(dark)],
  })
  defined.add(name)
}
export function applyTheme(name: string) {
  definePreset(name)
  setTheme(name)
}
