import type { languages } from 'monaco-editor-core/esm/vs/editor/editor.api'
import { textRules } from '../../plugins/todoHighlight'
export function tokenizer(enabled: boolean): languages.IMonarchLanguage {
  return {
    ignoreCase: true,
    tokenizer: {
      root: [
        [/\/\/$/, 'comment'],
        [/\/\//, 'comment', '@line'],
        [/\bnote\b(?=\s*(?::|\w+\s*\{|\{))/, 'keyword', '@noteStart'],
        [/\/\*/, 'comment', '@comment'],
        [
          /(Table|Enum|Project|TableGroup|TablePartial)(\s+)([\w.]+)/,
          ['keyword', 'white', 'entity'],
        ],
        [/\b(table|ref|indexes|enum|project|note|as|tablegroup)\b/, 'keyword'],
        [
          /\b(int|serial|integer|bigint|text|varchar|decimal|char|boolean|float|uuid|double|datetime|timestamp|date|time|json|numeric)\b/,
          'type',
        ],
        [/\b(increment|pk|unique|not|null|default|primary|key|true|false)\b/, 'constraint'],
        [/'[^']*'|"[^"]*"|`[^`]*`/, 'string'],
        [/\d+/, 'number'],
        [/[<>-]+/, 'operator'],
        [/[{}()[\]]/, 'delimiter'],
      ],
      comment: [[/\*\//, 'comment', '@pop'], ...textRules('comment', enabled)],

      line: textRules('comment', enabled, true),
      noteStart: [
        [/'''/, { switchTo: '@multi', token: 'string' }],
        [/'/, { token: 'string', switchTo: '@single' }],
        [/"/, { token: 'string', switchTo: '@double' }],
        [/\s+|\w+|[:{]/, 'keyword'],
        [/./, '@rematch', '@pop'],
      ],
      multi: [[/'''/, 'string', '@pop'], ...textRules('string', enabled)],
      single: [[/\\./, 'string'], [/'/, 'string', '@pop'], ...textRules('string', enabled)],
      double: [[/\\./, 'string'], [/"/, 'string', '@pop'], ...textRules('string', enabled)],
    },
  }
}
