import './editorFeatures'
import * as monaco from 'monaco-editor-core/esm/vs/editor/editor.api'
import EditorWorker from '../../../workers/editor.js?worker'
import { registerThemes } from '../themes/monaco'
export function registerDbml() {
  if (monaco.languages.getLanguages().some((l) => l.id === 'dbml')) return
  registerThemes()
  Object.assign(self, { MonacoEnvironment: { getWorker: () => new EditorWorker() } })
  monaco.languages.register({ id: 'dbml' })
  monaco.languages.setMonarchTokensProvider('dbml', {
    ignoreCase: true,
    tokenizer: {
      root: [
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],
        [
          /(Table|Enum|Project|TableGroup|TablePartial)(\s+)([\w.]+)/,
          ['keyword', 'white', 'entity'],
        ],
        [/\b(table|ref|indexes|enum|project|note|as|tablegroup)\b/, 'keyword'],
        [
          /\b(int|serial|integer|bigint|text|varchar|decimal|char|boolean|float|uuid|double|datetime|timestamp|date|time|json|numeric|order_status)\b/,
          'type',
        ],
        [/\b(increment|pk|unique|not|null|default|primary|key|true|false)\b/, 'constraint'],
        [/'[^']*'|"[^"]*"|`[^`]*`/, 'string'],
        [/\d+/, 'number'],
        [/[<>-]+/, 'operator'],
        [/[{}()[\]]/, 'delimiter'],
      ],
      comment: [
        [/\*\//, 'comment', '@pop'],
        [/./, 'comment'],
      ],
    },
  })
  monaco.languages.setLanguageConfiguration('dbml', {
    brackets: [
      ['{', '}'],
      ['[', ']'],
      ['(', ')'],
    ],
    autoClosingPairs: [
      { open: '{', close: '}' },
      { open: '[', close: ']' },
      { open: '(', close: ')' },
    ],
    comments: { lineComment: '//', blockComment: ['/*', '*/'] },
    indentationRules: { increaseIndentPattern: /\{\s*$/, decreaseIndentPattern: /^\s*\}/ },
  })
  monaco.languages.registerCompletionItemProvider('dbml', {
    provideCompletionItems(model, pos) {
      const word = model.getWordUntilPosition(pos)
      const range = new monaco.Range(
        pos.lineNumber,
        word.startColumn,
        pos.lineNumber,
        word.endColumn,
      )
      return {
        suggestions: Object.entries({
          Table: 'Table ${1:name} {\n  id integer [pk, increment]\n  $0\n}',
          Ref: 'Ref: ${1:orders.user_id} > ${2:users.id}',
          Enum: 'Enum ${1:status} {\n  ${2:active}\n}',
        }).map(([label, insertText]) => ({
          label,
          range,
          insertText,
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
        })),
      }
    },
  })
}
