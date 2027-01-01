import type { Card, Frame } from '@/domain/diagram/annotations'
import type { Point } from '@/domain/diagram/types'
import { contrast, palette } from './palette'
type Pen = CanvasRenderingContext2D

export function drawGroup(c: Pen, g: Frame, dark: boolean) {
  c.save()
  c.translate(g.x, g.y)
  c.beginPath()
  c.roundRect(0, 0, g.width, g.height, 14)
  if (g.collapsed) {
    c.fillStyle = palette(dark).body
    c.fill()
  }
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
  c.fillText(g.group.name, 26, 23, g.width - 112)
  if (g.group.note) c.fillText('ⓘ', g.width - 78, 23)
  if (g.locked) {
    c.strokeStyle = c.fillStyle
    c.beginPath()
    c.arc(g.width - 46, 16, 4, Math.PI, 0)
    c.stroke()
    c.fillRect(g.width - 52, 16, 12, 9)
  }
  const d = g.collapsed ? -1 : 1
  c.strokeStyle = c.fillStyle
  c.beginPath()
  c.moveTo(g.width - 24, 18 - d * 2)
  c.lineTo(g.width - 19, 18 + d * 3)
  c.lineTo(g.width - 14, 18 - d * 2)
  c.stroke()
  if (g.collapsed) {
    c.font = '500 12px Inter,sans-serif'
    c.fillStyle = palette(dark).type
    const count = g.group.members.length
    c.fillText(count === 1 ? '1 table' : count + ' tables', 26, 46)
  }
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
