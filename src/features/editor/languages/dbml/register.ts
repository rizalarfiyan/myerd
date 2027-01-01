import '../../config/contributions'
import * as runtime from '../../config/runtime.js'
import type * as monaco from 'monaco-editor-core/esm/vs/editor/editor.api'
import { registerWorker } from '../../config/worker'
import { configuration } from './configuration'
import { snippets } from './snippets'
import { tokenizer } from './tokenizer'
let current: boolean | undefined
let provider: monaco.IDisposable | undefined
export function configureTags(enabled: boolean) {
  if (current === enabled) return
  provider?.dispose()
  provider = runtime.setMonarchTokensProvider('dbml', tokenizer(enabled))
  current = enabled
}
export function registerDbml(enabled: boolean) {
  if (!runtime.getLanguages().some((l) => l.id === 'dbml')) {
    registerWorker()
    runtime.register({ id: 'dbml' })
    runtime.setLanguageConfiguration('dbml', configuration)
    registerSnippets()
  }
  configureTags(enabled)
}
function registerSnippets() {
  runtime.registerCompletionItemProvider('dbml', {
    provideCompletionItems(model, pos) {
      const word = model.getWordUntilPosition(pos)
      const range = new runtime.Range(
        pos.lineNumber,
        word.startColumn,
        pos.lineNumber,
        word.endColumn,
      )
      return {
        suggestions: Object.entries(snippets).map(([label, insertText]) => ({
          label,
          range,
          insertText,
          kind: runtime.CompletionItemKind.Snippet,
          insertTextRules: runtime.CompletionItemInsertTextRule.InsertAsSnippet,
        })),
      }
    },
  })
}
