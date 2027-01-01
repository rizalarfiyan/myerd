import type * as api from 'monaco-editor-core/esm/vs/editor/editor.api'
export declare const {
  create,
  setModelMarkers,
  remeasureFonts,
  defineTheme,
  setTheme,
}: typeof api.editor
export declare const {
  getLanguages,
  register,
  setMonarchTokensProvider,
  setLanguageConfiguration,
  registerCompletionItemProvider,
  CompletionItemKind,
  CompletionItemInsertTextRule,
}: typeof api.languages
export declare const { Range, MarkerSeverity }: typeof api
