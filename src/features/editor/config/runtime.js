// Only import the standalone APIs used by this editor. Keep these internal
// entry points together so upgrades can be checked against editor.api.d.ts.
export {
  create,
  setModelMarkers,
  remeasureFonts,
  defineTheme,
  setTheme,
} from 'monaco-editor-core/esm/vs/editor/standalone/browser/standaloneEditor.js'
export {
  getLanguages,
  register,
  setMonarchTokensProvider,
  setLanguageConfiguration,
  registerCompletionItemProvider,
} from 'monaco-editor-core/esm/vs/editor/standalone/browser/standaloneLanguages.js'
export { Range } from 'monaco-editor-core/esm/vs/editor/common/core/range.js'
export {
  MarkerSeverity,
  CompletionItemKind,
  CompletionItemInsertTextRule,
} from 'monaco-editor-core/esm/vs/editor/common/standalone/standaloneEnums.js'
