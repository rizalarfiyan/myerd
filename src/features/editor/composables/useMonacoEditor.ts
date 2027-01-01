import { onMounted, onBeforeUnmount, watch, type Ref } from 'vue'
import * as runtime from '../config/runtime.js'
import type * as monaco from 'monaco-editor-core/esm/vs/editor/editor.api'
import { registerDbml, configureTags } from '../languages/dbml/register'
import { baseOptions, editorOptions } from '../config/options'
import { applyTheme, definePreset } from '../themes/registry'
import { themeName } from '../themes/catalog'
import { useEditorNavigation } from './useEditorNavigation'
import { useEditorStore } from '../stores/editor'
import { useSettingsStore } from '@/features/settings/stores/settings'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'

export function useMonacoEditor(el: Ref<HTMLElement | undefined>) {
  const state = useEditorStore()
  const settings = useSettingsStore()
  const { edit } = useWorkspaceSession()
  let editor: monaco.editor.IStandaloneCodeEditor
  const options = () => editorOptions(settings)
  const theme = () => themeName(settings)
  watch(theme, (name) => applyTheme(name))
  watch(() => settings.tags, configureTags)
  watch(options, (value) => editor.updateOptions(value))
  watch(
    () => settings.tabSize,
    (tabSize) => editor.getModel()?.updateOptions({ tabSize, indentSize: tabSize }),
  )
  function markers() {
    const e = state.error
    runtime.setModelMarkers(
      editor.getModel()!,
      'dbml',
      e
        ? [
            {
              severity: runtime.MarkerSeverity.Error,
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
    registerDbml(settings.tags)
    definePreset(theme())
    editor = runtime.create(el.value!, {
      value: state.source,
      language: 'dbml',
      ...baseOptions,
      ...options(),
      tabSize: settings.tabSize,
      theme: theme(),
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
    document.fonts.ready.then(() => runtime.remeasureFonts())
  })
  useEditorNavigation(() => editor)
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
