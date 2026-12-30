import { onMounted, onBeforeUnmount, watch, type Ref } from 'vue'
import * as monaco from 'monaco-editor-core/esm/vs/editor/editor.api'
import { registerDbml } from '../languages/dbml'
import { useEditorStore } from '../stores/editor'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'

export function useMonacoEditor(el: Ref<HTMLElement | undefined>) {
  const state = useEditorStore()
  const settings = useSettingsStore()
  const { edit } = useWorkspaceSession()
  let editor: monaco.editor.IStandaloneCodeEditor
  function options(): monaco.editor.IEditorOptions {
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
  watch(options, (value) => editor.updateOptions(value))
  watch(
    () => settings.tabSize,
    (tabSize) => editor.getModel()?.updateOptions({ tabSize, indentSize: tabSize }),
  )
  function markers() {
    const e = state.error
    monaco.editor.setModelMarkers(
      editor.getModel()!,
      'dbml',
      e
        ? [
            {
              severity: monaco.MarkerSeverity.Error,
              message: e.message,
              startLineNumber: e.line,
              startColumn: e.column,
              endLineNumber: e.line,
              endColumn: e.column + 1,
            },
          ]
        : [],
    )
  }
  onMounted(() => {
    registerDbml()
    editor = monaco.editor.create(el.value!, {
      value: state.source,
      language: 'dbml',
      theme: settings.dark ? 'night' : 'day',
      automaticLayout: true,
      fontFamily: 'JetBrains Mono,monospace',
      ...options(),
      fontLigatures: false,
      minimap: { enabled: false },
      lineNumbersMinChars: 3,
      scrollBeyondLastLine: false,
      tabSize: settings.tabSize,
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
    })
    editor.onDidChangeModelContent(() => edit(editor.getValue()))
    editor.onDidChangeCursorPosition(({ position: p }) =>
      state.$patch({ line: p.lineNumber, column: p.column }),
    )
    editor.onDidChangeCursorSelection(() => {
      const model = editor.getModel()
      state.selected = (editor.getSelections() ?? []).reduce(
        (sum, range) => sum + (model?.getValueLengthInRange(range) ?? 0),
        0,
      )
    })
    markers()
    document.fonts.ready.then(() => monaco.editor.remeasureFonts())
  })
  watch(
    () => settings.dark,
    (d) => monaco.editor.setTheme(d ? 'night' : 'day'),
  )
  watch(() => state.error, markers)
  onBeforeUnmount(() => editor?.dispose())
  return {
    action(name: string) {
      editor.focus()
      editor.trigger('toolbar', name, null)
    },
    jump() {
      if (state.error) {
        editor.focus()
        editor.setPosition({ lineNumber: state.error.line, column: state.error.column })
        editor.revealLineInCenter(state.error.line)
      }
    },
  }
}
