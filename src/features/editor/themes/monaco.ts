import * as monaco from 'monaco-editor-core/esm/vs/editor/editor.api'
const tokens = [
  'keyword',
  'entity',
  'type',
  'constraint',
  'string',
  'number',
  'comment',
  'delimiter',
  'operator',
]
function rules(colors: string[]) {
  return tokens.map((token, index) => ({ token, foreground: colors[index] }))
}
export function registerThemes() {
  monaco.editor.defineTheme('night', {
    base: 'vs-dark',
    inherit: true,
    rules: rules([
      'C79AFF',
      '78C4FF',
      '6ADCC4',
      'F7B676',
      'E6DB93',
      '91B8FF',
      '78869B',
      'BED0E7',
      'F091AD',
    ]),
    colors: {
      'editor.background': '#12151e',
      'editor.foreground': '#dfe5f2',
      'editorLineNumber.foreground': '#617087',
      'editor.lineHighlightBackground': '#1c212e',
      'editorCursor.foreground': '#24C1AC',
      'editorIndentGuide.background1': '#262c3a',
    },
  })
  monaco.editor.defineTheme('day', {
    base: 'vs',
    inherit: true,
    rules: rules([
      '7B34CA',
      '155E9F',
      '087464',
      'B5540B',
      '825000',
      '2454AD',
      '687891',
      '344462',
      'AF3055',
    ]),
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#243045',
      'editorLineNumber.foreground': '#8390a4',
      'editor.lineHighlightBackground': '#f0f5fa',
      'editorCursor.foreground': '#24C1AC',
      'editorIndentGuide.background1': '#e1e7ef',
    },
  })
}
