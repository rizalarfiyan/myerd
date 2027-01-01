import type { languages } from 'monaco-editor-core/esm/vs/editor/editor.api'
const tags = {
  todo: ['79B8FF', '155EA8'],
  fixme: ['FF8C8C', 'BF2424'],
  bug: ['FF8077', 'AD1616'],
  hack: ['FFA667', '994400'],
  note: ['D2A4FF', '7336B9'],
  important: ['FFDC75', '875600'],
  optimize: ['58DBC4', '006554'],
}
export function tagRules(dark: boolean) {
  return Object.entries(tags).map(([tag, colors]) => ({
    token: 'task.' + tag,
    foreground: colors[dark ? 0 : 1],
    fontStyle: 'bold',
  }))
}
export function textRules(
  base: string,
  enabled: boolean,
  line = false,
): languages.IMonarchLanguageRule[] {
  const rules: languages.IMonarchLanguageRule[] = []
  const action = (token: string) =>
    line ? { cases: { '@eos': { token, next: '@pop' }, '@default': token } } : token
  if (enabled)
    for (const tag of Object.keys(tags))
      rules.push([new RegExp('\\b' + tag + '\\b', 'i'), action('task.' + tag)])
  rules.push([/\w+|[^\w*'"\\/]+|./, action(base)])
  return rules
}
