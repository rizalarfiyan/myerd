import { rules } from '../tokens'
export const night = {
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
}
export const day = {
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
}
