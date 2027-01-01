import type { Card, Frame } from '@/domain/diagram/annotations'
import type { Point } from '@/domain/diagram/types'
import { contrast, palette } from './palette'
type Pen = CanvasRenderingContext2D

export function drawGroup(c: Pen, g: Frame, dark: boolean) {
  c.save()
  c.translate(g.x, g.y)
  c.beginPath()
  c.roundRect(0, 0, g.width, g.height, 14)
  c.fillStyle = g.color + '12'
  c.fill()
  c.strokeStyle = g.color
  c.lineWidth = 1.5
  c.stroke()
  c.fillStyle = g.color
  c.beginPath()
  c.roundRect(12, 9, 6, 18, 3)
  c.fill()
  c.fillStyle = palette(dark).title
  c.font = '600 14px Inter,sans-serif'
  c.fillText(g.group.name, 26, 23, g.width - 60)
  if (g.group.note) c.fillText('ⓘ', g.width - 26, 23)
  c.restore()
}

export function drawNote(c: Pen, card: Card, p: Point) {
  c.save()
  c.translate(p.x, p.y)
  const color = card.note.color ?? '#ffedac'
  c.fillStyle = color
  c.beginPath()
  c.roundRect(0, 0, card.width, card.height, 8)
  c.fill()
  c.fillStyle = '#00000010'
  c.fillRect(0, 34, card.width, 1)
  c.fillStyle = contrast(color)
  c.font = '600 14px Inter,sans-serif'
  c.fillText(card.note.name, 16, 23, 248)
  c.font = '13px Inter,sans-serif'
  card.lines.forEach((line, i) => c.fillText(line, 16, 56 + i * 19, 248))
  c.restore()
}
