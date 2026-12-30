<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as monaco from 'monaco-editor/editor/editor.api'
import 'monaco-editor/editor/contrib/clipboard/browser/clipboard'
import 'monaco-editor/editor/contrib/contextmenu/browser/contextmenu'
import 'monaco-editor/editor/contrib/find/browser/findController'
import 'monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching'
import 'monaco-editor/editor/contrib/suggest/browser/suggestController'
import 'monaco-editor/editor/contrib/snippet/browser/snippetController2'
import 'monaco-editor/editor/contrib/hover/browser/hoverContribution'
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import { useWorkspace } from '../stores/workspace'

const w = useWorkspace()
const el = ref<HTMLElement>()
const emit = defineEmits<{ cursor: [number, number] }>()
let editor: monaco.editor.IStandaloneCodeEditor

function init() {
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
  for (const dark of [true, false]) {
    const colors = dark
      ? ['C79AFF', '78C4FF', '6ADCC4', 'F7B676', 'E6DB93', '91B8FF', '78869B', 'BED0E7', 'F091AD']
      : ['7B34CA', '155E9F', '087464', 'B5540B', '825000', '2454AD', '687891', '344462', 'AF3055']
    monaco.editor.defineTheme(dark ? 'night' : 'day', {
      base: dark ? 'vs-dark' : 'vs',
      inherit: true,
      rules: [
        'keyword',
        'entity',
        'type',
        'constraint',
        'string',
        'number',
        'comment',
        'delimiter',
        'operator',
      ].map((token, i) => ({ token, foreground: colors[i] })),
      colors: {
        'editor.background': dark ? '#12151e' : '#ffffff',
        'editor.foreground': dark ? '#dfe5f2' : '#243045',
        'editorLineNumber.foreground': dark ? '#617087' : '#8390a4',
        'editor.lineHighlightBackground': dark ? '#1c212e' : '#f0f5fa',
        'editorCursor.foreground': '#24C1AC',
        'editorIndentGuide.background1': dark ? '#262c3a' : '#e1e7ef',
      },
    })
  }
}
function markers() {
  const e = w.error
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
  if (!monaco.languages.getLanguages().some((l) => l.id === 'dbml')) init()
  editor = monaco.editor.create(el.value!, {
    value: w.active.source,
    language: 'dbml',
    theme: w.dark ? 'night' : 'day',
    automaticLayout: true,
    fontFamily: 'JetBrains Mono,monospace',
    fontSize: 13,
    lineHeight: 23,
    fontLigatures: false,
    minimap: { enabled: false },
    lineNumbersMinChars: 3,
    scrollBeyondLastLine: false,
    tabSize: 2,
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
  editor.onDidChangeModelContent(() => w.edit(editor.getValue()))
  editor.onDidChangeCursorPosition(({ position: p }) => emit('cursor', p.lineNumber, p.column))
  markers()
  document.fonts.ready.then(() => monaco.editor.remeasureFonts())
})
watch(
  () => w.dark,
  (d) => monaco.editor.setTheme(d ? 'night' : 'day'),
)
watch(() => w.error, markers)
onBeforeUnmount(() => editor?.dispose())
defineExpose({
  action(name: string) {
    editor.focus()
    editor.trigger('toolbar', name, null)
  },
  jump() {
    if (w.error) {
      editor.focus()
      editor.setPosition({ lineNumber: w.error.line, column: w.error.column })
      editor.revealLineInCenter(w.error.line)
    }
  },
})
</script>
<template><div ref="el" class="editor"></div></template>
