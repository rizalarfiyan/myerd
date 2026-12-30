import { drawLine, drawTable } from '@/features/diagram/rendering/paint'
import type { useDiagramStore } from '@/features/diagram/stores/diagram'
export async function renderPng(
  diagram: Pick<ReturnType<typeof useDiagramStore>, 'extent' | 'lines' | 'tables' | 'positions'>,
  dark: boolean,
  labels: boolean,
) {
  const b = diagram.extent,
    canvas = document.createElement('canvas')
  const scale = Math.min(2, 8192 / (b.width + 80), 8192 / (b.height + 80))
  canvas.width = Math.ceil((b.width + 80) * scale)
  canvas.height = Math.ceil((b.height + 80) * scale)
  const c = canvas.getContext('2d')!
  c.fillStyle = dark ? '#10131b' : '#f7f9fc'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.scale(scale, scale)
  c.translate(40 - b.x, 40 - b.y)
  diagram.lines.forEach((line) => drawLine(c, line, dark, labels))
  for (const { table, box, color } of diagram.tables)
    drawTable(c, table, box, diagram.positions[box.id]!, color, dark)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('Could not generate image')
  return blob
}
