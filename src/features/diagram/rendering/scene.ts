import { Layer } from 'konva/lib/Layer'
import { Shape } from 'konva/lib/Shape'
import type { Stage } from 'konva/lib/Stage'
import type { Point, Size, View } from '@/domain/diagram/types'
import type { Box, Path } from '@/domain/diagram/geometry'
import { anchor, row } from '@/domain/diagram/geometry'
import { visibleRect } from '@/domain/diagram/navigation'
import { createShapeCache } from './cache'
import { drawLine } from './paint'

type Paint = (ctx: CanvasRenderingContext2D) => void
export interface ElementSpec {
  box: Box
  appearance: string
  paint: Paint
}
function shape(paint: Paint) {
  return new Shape({
    listening: false,
    perfectDrawEnabled: false,
    sceneFunc(ctx) {
      paint(ctx._context)
    },
  })
}
function layer(stage: Stage, name: string) {
  const result = new Layer({ listening: false })
  stage.add(result)
  result.getNativeCanvasElement().dataset.layer = name
  return result
}

export function createScene(stage: Stage, cacheEnabled: boolean) {
  const background = layer(stage, 'groups')
  const edges = layer(stage, 'relationships')
  const elements = layer(stage, 'elements')
  const overlay = layer(stage, 'interaction')
  const cache = createShapeCache()
  const nodes = new Map<string, { node: Shape; spec: ElementSpec }>()
  let active = '',
    selected = '',
    highlight = -1
  let originalIndex = 0
  let point: Point = { x: 0, y: 0 }
  let lines: Path[] = []
  let dark = true,
    labels = true
  let incident: ((p: Point) => Path[]) | undefined
  const fixedLines = shape((c) => {
    for (const line of lines) {
      if (line.ref.from.table === active || line.ref.to.table === active) continue
      drawLine(c, line, dark, labels, false, false)
    }
  })
  edges.add(fixedLines)
  const movingLines = shape((c) => {
    if (!incident) return
    for (const line of incident(point)) drawLine(c, line, dark, labels, false, false)
  })
  const outline = shape((c) => {
    const entry = nodes.get(selected)
    if (!entry) {
      for (const path of lines)
        if (path.ref.id === selected) drawLine(c, path, dark, labels, true, false)
      return
    }
    const { width, height } = entry.spec.box
    const { x, y } = entry.node.position()
    c.save()
    c.strokeStyle = '#26bfa9'
    c.lineWidth = 2.5
    c.beginPath()
    c.roundRect(x - 2, y - 2, width + 4, height + 4, 11)
    c.stroke()
    if (highlight >= 0) {
      c.fillStyle = '#25d9b839'
      c.fillRect(x, y + anchor(highlight) - row / 2, width, row)
      c.fillStyle = '#26bfa9'
      c.fillRect(x, y + anchor(highlight) - row / 2, 4, row)
    }
    c.restore()
  })
  overlay.add(movingLines, outline)
  function backgroundAndLinks(paint: Paint, paths: Path[], night: boolean, showLabels: boolean) {
    background.destroyChildren()
    background.add(shape(paint))
    lines = paths
    dark = night
    labels = showLabels
    edges.batchDraw()
    overlay.batchDraw()
  }
  function sync(specs: ElementSpec[], positions: Record<string, Point>, view: View, size: Size) {
    const rect = visibleRect(view, size)
    const keep = new Set<string>()
    const ratio = Math.min(2, Math.ceil(devicePixelRatio * view.scale))
    let order = 0
    for (const spec of specs) {
      const { id, width, height } = spec.box
      const p = positions[id]
      if (!p) continue
      if (
        id !== active &&
        (p.x + width + 24 < rect.x ||
          p.y + height + 24 < rect.y ||
          p.x > rect.x + rect.width + 24 ||
          p.y > rect.y + rect.height + 24)
      )
        continue
      keep.add(id)
      let entry = nodes.get(id)
      if (entry && entry.spec.appearance !== spec.appearance) {
        cache.remove(entry.node)
        entry.node.destroy()
        entry = undefined
      }
      if (!entry) {
        entry = { node: shape(spec.paint), spec }
        nodes.set(id, entry)
        elements.add(entry.node)
      }
      if (id !== active) {
        entry.node.position(p)
        // Match hit testing and PNG order after culling, restoration or a drag.
        if (entry.node.zIndex() !== order) entry.node.zIndex(order)
        order++
      }
      if (cacheEnabled) cache.update(entry.node, spec.box, view.scale < 0.28 ? 0 : ratio)
    }
    for (const [id, { node }] of nodes)
      if (!keep.has(id)) {
        cache.remove(node)
        node.destroy()
        nodes.delete(id)
      }
    elements.batchDraw()
    overlay.batchDraw()
  }
  function select(id: string, column: number) {
    selected = id
    highlight = column
    overlay.batchDraw()
  }
  function start(id: string, route?: typeof incident) {
    const node = nodes.get(id)?.node
    if (!node) return
    active = id
    point = node.position()
    incident = route
    originalIndex = node.zIndex()
    node.moveTo(overlay)
    outline.moveToTop()
    if (route) edges.batchDraw()
  }
  function move(p: Point) {
    point = p
    nodes.get(active)?.node.position(p)
    // Konva coalesces repeated pointer events into one animation frame.
    overlay.batchDraw()
  }
  function end(origin: Point) {
    const entry = nodes.get(active)
    if (entry) {
      entry.node.position(origin)
      entry.node.moveTo(elements)
      entry.node.zIndex(Math.min(originalIndex, elements.children.length - 1))
    }
    if (incident) edges.batchDraw()
    active = ''
    incident = undefined
    overlay.batchDraw()
  }
  function destroy() {
    cache.clear()
    nodes.clear()
    for (const l of [overlay, elements, edges, background]) l.destroy()
  }
  return { sync, select, backgroundAndLinks, start, move, end, destroy }
}
