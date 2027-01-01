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
export function rules(colors: string[]) {
  return tokens.map((token, index) => ({ token, foreground: colors[index] }))
}
