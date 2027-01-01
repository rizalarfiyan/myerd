import type { Box, Path } from '@/domain/diagram/geometry'
import { anchor, row } from '@/domain/diagram/geometry'
import type { Point, Size } from '@/domain/diagram/types'
type Pen = CanvasRenderingContext2D
export type Focus = {
  ids: Set<string>
  relationship: string
  column: number
  primary: string
  highlight: boolean
  animate: boolean
}
export function drawSelection(c: Pen, box: Box, p: Point, related: boolean, index: number) {
  c.save()
  c.strokeStyle = related ? '#26bfa988' : '#26bfa9'
  c.lineWidth = related ? 1.6 : 2.5
  c.beginPath()
  c.roundRect(p.x - 2, p.y - 2, box.width + 4, box.height + 4, 11)
  c.stroke()
  c.restore()
  if (index >= 0) drawRow(c, box, p, index)
}
export function drawRow(c: Pen, box: Box, p: Point, index: number) {
  if (box.collapsed) return
  const y = p.y + anchor(index) - row / 2
  c.fillStyle = '#25d9b839'
  c.fillRect(p.x, y, box.width, row)
  c.fillStyle = '#26bfa9'
  c.fillRect(p.x, y, 4, row)
}
export function drawMarquee(c: Pen, r: Point & Size) {
  c.fillStyle = '#25d9b826'
  c.strokeStyle = '#26bfa9'
  c.fillRect(r.x, r.y, r.width, r.height)
  c.strokeRect(r.x, r.y, r.width, r.height)
}
export function drawFlow(c: Pen, path: Path, offset: number) {
  const a = path.points
  c.save()
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(a[0]!, a[1]!)
  for (let i = 2; i < a.length; i += 2) c.lineTo(a[i]!, a[i + 1]!)
  c.lineWidth = 6
  c.strokeStyle = '#26bfa94d'
  c.stroke()
  c.lineWidth = 2.4
  c.strokeStyle = path.ref.color ?? '#20d8bb'
  c.setLineDash([9, 8])
  c.lineDashOffset = -offset
  c.stroke()
  c.restore()
}
export function drawPin(c: Pen, x: number, color: string) {
  c.save()
  c.translate(x, 20)
  c.fillStyle = color
  c.beginPath()
  c.roundRect(-8, -10, 16, 19, 4)
  c.fill()
  c.fillStyle = 'white'
  c.fill(new Path2D('M-4 -6H4L3 -4V0L5 2H1L0 7L-1 2H-5L-3 0V-4Z'))
  c.restore()
}
export function drawGuides(c: Pen, guides: Partial<Point>, area: Point & Size, scale: number) {
  if (guides.x === undefined && guides.y === undefined) return
  c.save()
  c.strokeStyle = '#26bfa9'
  c.lineWidth = 1.5 / scale
  c.setLineDash([6 / scale, 3 / scale])
  c.beginPath()
  if (guides.x !== undefined) {
    c.moveTo(guides.x, area.y)
    c.lineTo(guides.x, area.y + area.height)
  }
  if (guides.y !== undefined) {
    c.moveTo(area.x, guides.y)
    c.lineTo(area.x + area.width, guides.y)
  }
  c.stroke()
  c.restore()
}
