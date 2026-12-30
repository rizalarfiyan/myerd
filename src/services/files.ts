export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name.replace(/[\\/:*?"<>|]/g, '_')
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export async function readText(file: File, limit: number) {
  if (file.size > limit * 1024 * 1024) throw new Error('File exceeds ' + limit + ' MB')
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  if (!text.trim() || text.includes('\0')) throw new Error('Choose a nonempty UTF-8 DBML file')
  return text
}
