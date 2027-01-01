export const snippets = {
  Table: 'Table ${1:name} {\n  id integer [pk, increment]\n  $0\n}',
  Ref: 'Ref: ${1:orders.user_id} > ${2:users.id}',
  Enum: 'Enum ${1:status} {\n  ${2:active}\n}',
  Note: "Note ${1:todoNote} {\n  '''${2:TODO: }'''\n}",
  TableGroup: 'TableGroup "${1:Group}" {\n  ${2:users}\n}',
}

function identifier(name: string) {
  if (/^[a-z_]\w*$/i.test(name)) return name
  return '"' + name.replaceAll('"', '\\"') + '"'
}
export function annotationSnippet(group: boolean, ids: string[], existing: string[] = []) {
  const base = group ? 'New group' : 'todoNote'
  const taken = new Set(existing)
  let placeholder = base
  for (let n = 2; taken.has(placeholder); n++) placeholder = base + n
  if (!group) return { text: 'Note ' + placeholder + " {\n  '''TODO: '''\n}", placeholder }
  const names = ids.map((id) => {
    const [schema, name] = JSON.parse(id) as [string, string]
    if (schema === 'public') return identifier(name)
    return identifier(schema) + '.' + identifier(name)
  })
  return {
    text:
      'TableGroup "' +
      placeholder +
      '" {\n  ' +
      (names.join('\n  ') || '// Add tables here') +
      '\n}',
    placeholder,
  }
}
