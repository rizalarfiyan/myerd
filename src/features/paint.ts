import { header, anchor, type Box, type Path } from '../domain/geometry'
import type { Point, Table } from '../domain/model'
export const colors = ['#6ba6ff', '#ad8afa', '#41d3b2', '#f3ad61', '#f483aa', '#52c5e9']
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
  c.strokeStyle = fk ? (dark ? '#72acf9' : '#226dd5') : dark ? '#f9bd5e' : '#b27000'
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
  selected = false,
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
  c.save()
  c.translate(p.x, p.y)
  const { width: w, height: h } = b
  c.beginPath()
  c.roundRect(0, 0, w, h, 10)
  c.fillStyle = dark ? '#191f2c' : '#ffffff'
  c.shadowBlur = dark ? 12 : 18
  c.shadowColor = dark ? '#00000044' : '#16203a1c'
  c.shadowOffsetY = 4
  c.fill()
  c.shadowColor = 'transparent'
  c.lineWidth = selected ? 2 : 1.2
  c.strokeStyle = selected ? '#39d7c2' : dark ? '#394254' : '#cbd5e1'
  c.stroke()
  c.clip()
  c.fillStyle = color + (dark ? '26' : '2c')
  c.fillRect(0, 0, w, header)
  c.strokeStyle = color + '55'
  line(c, 0, header, w, header)
  c.lineWidth = 1.65
  c.strokeStyle = dark ? color : '#364761'
  c.beginPath()
  c.roundRect(15, 13.5, 16, 15, 2)
  c.stroke()
  line(c, 15, 18.5, 31, 18.5)
  line(c, 20, 19, 20, 28)
  c.textBaseline = 'middle'
  c.fillStyle = dark ? '#f6f7ff' : '#182339'
  c.font = '650 15px Inter,sans-serif'
  c.fillText(t.name, 41, 22, w - 54)
  t.columns.forEach((col, i) => {
    const y = anchor(i)
    if (col.pk) keyIcon(c, col.fk ? 11 : 21, y, false, dark)
    if (col.fk) keyIcon(c, col.pk ? 27 : 21, y, true, dark)
    c.textAlign = 'left'
    c.font = '500 13px Inter,sans-serif'
    c.fillStyle = dark ? '#e1e6f1' : '#24334a'
    c.fillText(col.name, 38, y)
    c.textAlign = 'right'
    c.fillStyle = dark ? '#98a5bd' : '#556782'
    c.font = '12px Inter,sans-serif'
    c.fillText(col.type, w - 14, y)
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
  const a = path.points
  c.save()
  c.strokeStyle = selected ? '#2dd4bf' : dark ? '#8594b0' : '#7184a0'
  c.lineWidth = selected ? 2.8 : 1.6
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(a[0]!, a[1]!)
  for (let i = 2; i < a.length - 2; i += 2) c.arcTo(a[i]!, a[i + 1]!, a[i + 2]!, a[i + 3]!, 6)
  c.lineTo(a.at(-2)!, a.at(-1)!)
  c.stroke()
  if (!detail && c.getTransform().a < 0.28) {
    c.restore()
    return
  }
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
      c.fillStyle = selected ? '#2dd4bf' : dark ? '#a7b6ce' : '#4f6481'
      c.font = '600 11px Inter,sans-serif'
      c.textAlign = 'center'
      c.fillText(many ? 'N' : '1', x + sign * 18, y - 7)
    }
  }
  end(a[0]!, a[1]!, path.left, path.ref.from.many)
  end(a.at(-2)!, a.at(-1)!, path.right, path.ref.to.many)
  c.restore()
}
