import { header, anchor, type Box, type Path } from '@/domain/diagram/geometry'
import type { Point } from '@/domain/diagram/types'
import type { Table } from '@/domain/schema/types'
import { contrast, palette } from './palette'
type Pen = CanvasRenderingContext2D

function line(c: Pen, ...points: number[]) {
  c.beginPath()
  c.moveTo(points[0]!, points[1]!)
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
  c.stroke()
}
function keyIcon(c: Pen, x: number, y: number, fk: boolean, dark: boolean) {
  c.save()
  c.translate(x, y)
  c.scale(0.68, 0.68)
  c.translate(-12, -12)
  c.strokeStyle = fk ? palette(dark).foreign : palette(dark).primary
  c.lineWidth = 2.1
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.stroke(
    new Path2D(
      fk
        ? 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'
        : 'M2 18l8.2-8.2A6 6 0 1 1 14.2 13.8L12 16H9V19H6V22H2Z M17 7h.01',
    ),
  )
  c.restore()
}
export function drawTable(
  c: Pen,
  t: Table,
  b: Box,
  p: Point,
  color: string,
  dark: boolean,
  detail = true,
) {
  const matrix = c.getTransform()
  const x = matrix.e + p.x * matrix.a,
    y = matrix.f + p.y * matrix.d
  if (
    x > c.canvas.width ||
    y > c.canvas.height ||
    x + b.width * matrix.a < 0 ||
    y + b.height * matrix.d < 0
  )
    return
  if (!detail && matrix.a < 0.28) {
    c.fillStyle = color
    c.fillRect(p.x, p.y, b.width, b.height)
    return
  }
  const theme = palette(dark)
  c.save()
  c.translate(p.x, p.y)
  const { width: w, height: h } = b
  c.beginPath()
  c.roundRect(0, 0, w, h, 10)
  c.fillStyle = theme.body
  c.shadowBlur = theme.shadowBlur
  c.shadowColor = theme.shadow
  c.shadowOffsetY = 4
  c.fill()
  c.shadowColor = 'transparent'
  c.lineWidth = 1.2
  c.strokeStyle = theme.border
  c.stroke()
  c.clip()
  const ink = t.headerColor ? contrast(t.headerColor) : undefined
  c.fillStyle = t.headerColor ?? color + theme.tint
  c.fillRect(0, 0, w, header)
  c.strokeStyle = color + '55'
  line(c, 0, header, w, header)
  c.lineWidth = 1.65
  c.strokeStyle = ink ?? theme.icon ?? color
  c.beginPath()
  c.roundRect(15, 13.5, 16, 15, 2)
  c.stroke()
  line(c, 15, 18.5, 31, 18.5)
  line(c, 20, 19, 20, 28)
  c.textBaseline = 'middle'
  c.fillStyle = ink ?? theme.title
  c.font = '650 15px Inter,sans-serif'
  c.fillText(t.name, 41, 22, w - 103)
  if (!detail) {
    c.strokeStyle = c.fillStyle
    const d = b.collapsed ? -1 : 1
    line(c, w - 23, 21 - 3 * d, w - 18, 21 + 2 * d, w - 13, 21 - 3 * d)
  }
  if (b.collapsed) {
    c.font = '12px Inter,sans-serif'
    c.textAlign = 'right'
    c.fillText(String(t.columns.length), w - 60, 21)
    c.restore()
    return
  }
  t.columns.forEach((col, i) => {
    const y = anchor(i)
    const both = col.pk && col.fk
    if (col.pk) keyIcon(c, both ? 11 : 21, y, false, dark)
    if (col.fk) keyIcon(c, both ? 27 : 21, y, true, dark)
    c.textAlign = 'left'
    c.font = '500 13px Inter,sans-serif'
    c.fillStyle = theme.field
    c.fillText(col.name, 38, y)
    c.textAlign = 'right'
    c.fillStyle = theme.type
    c.font = '12px Inter,sans-serif'
    let typeX = w - 14
    if (!b.metadata) {
      c.fillText(col.type, typeX, y)
      return
    }
    if (col.note) typeX -= 20
    if (col.required) {
      c.font = 'bold 14px Inter,sans-serif'
      c.fillText('!', typeX, y)
      typeX -= 14
    }
    if (col.enumId) {
      c.font = 'bold 12px Inter,sans-serif'
      c.fillText('E', typeX, y)
      typeX -= 18
    }
    c.font = '12px Inter,sans-serif'
    c.fillText(col.type, typeX, y)
    if (col.note) {
      c.strokeStyle = theme.type
      c.lineWidth = 1.2
      c.strokeRect(w - 24, y - 6, 12, 11)
      line(c, w - 21, y - 2, w - 15, y - 2)
      line(c, w - 21, y + 1, w - 17, y + 1)
    }
  })
  c.restore()
}
export function drawLine(
  c: Pen,
  path: Path,
  dark: boolean,
  labels: boolean,
  selected = false,
  detail = true,
) {
  const theme = palette(dark)
  const a = path.points
  c.save()
  c.strokeStyle = path.ref.color ?? theme.line
  c.lineWidth = selected ? 2.8 : 1.6
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(a[0]!, a[1]!)
  for (let i = 2; i < a.length - 2; i += 2) c.arcTo(a[i]!, a[i + 1]!, a[i + 2]!, a[i + 3]!, 6)
  c.lineTo(a.at(-2)!, a.at(-1)!)
  if (selected) {
    c.save()
    c.strokeStyle = '#2dd4bf99'
    c.lineWidth = 7
    c.stroke()
    c.restore()
  }
  c.stroke()
  if (!detail && c.getTransform().a < 0.28) {
    c.restore()
    return
  }
  const labelColor = theme.label
  function end(x: number, y: number, left: boolean, many: boolean) {
    const sign = left ? -1 : 1
    c.fillStyle = c.strokeStyle
    c.beginPath()
    c.arc(x, y, 3, 0, 2 * Math.PI)
    c.fill()
    if (many) {
      line(c, x + sign * 2, y - 6, x + sign * 13, y, x + sign * 2, y + 6)
    } else line(c, x + sign * 9, y - 5, x + sign * 9, y + 5)
    if (labels) {
      c.fillStyle = labelColor
      c.font = '600 11px Inter,sans-serif'
      c.textAlign = 'center'
      c.fillText(many ? 'N' : '1', x + sign * 18, y - 7)
    }
  }
  end(a[0]!, a[1]!, path.left, path.ref.from.many)
  end(a.at(-2)!, a.at(-1)!, path.right, path.ref.to.many)
  c.restore()
}
