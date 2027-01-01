import type * as monaco from 'monaco-editor-core/esm/vs/editor/editor.api'
import type { useSettingsStore } from '@/features/settings/stores/settings'
export function editorOptions(
  settings: ReturnType<typeof useSettingsStore>,
): monaco.editor.IEditorOptions {
  return {
    fontSize: settings.fontSize,
    lineHeight: settings.fontSize + 10,
    wordWrap: settings.wrap ? 'on' : 'off',
    lineNumbers: settings.lineNumbers ? 'on' : 'off',
    multiCursorModifier: 'alt',
    columnSelection: false,
    selectionHighlight: true,
    dragAndDrop: true,
  }
}
export const baseOptions: monaco.editor.IStandaloneEditorConstructionOptions = {
  automaticLayout: true,
  glyphMargin: false,
  wrappingIndent: 'none',
  autoDetectHighContrast: false,
  fontFamily: 'JetBrains Mono,monospace',

  fontLigatures: false,
  minimap: { enabled: false },
  lineNumbersMinChars: 3,
  scrollBeyondLastLine: false,

  insertSpaces: true,
  detectIndentation: false,
  folding: false,
  renderLineHighlight: 'line',
  lineDecorationsWidth: 16,
  overviewRulerLanes: 0,
  padding: { top: 15, bottom: 22 },
  scrollbar: { verticalScrollbarSize: 7, horizontalScrollbarSize: 7 },
  bracketPairColorization: { enabled: false },
  stickyScroll: { enabled: false },
  wordBasedSuggestions: 'off',
  autoIndent: 'full',
  ariaLabel: 'DBML editor',
  fixedOverflowWidgets: true,
}
