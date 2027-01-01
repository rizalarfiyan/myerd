import type { Frame } from '@/domain/diagram/annotations'
import { drawGroup } from './annotations'
import { Layer } from 'konva/lib/Layer'
import { Shape } from 'konva/lib/Shape'
import type { Stage } from 'konva/lib/Stage'
import type { Point, Size, View } from '@/domain/diagram/types'
import type { Box, Path } from '@/domain/diagram/geometry'
import { Animation } from 'konva/lib/Animation'
import { Group } from 'konva/lib/Group'
import { drawGuides, drawSelection, drawMarquee, drawRow, drawFlow, type Focus } from './overlay'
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
  const moving = new Group({ listening: false })
  const active = new Set<string>()
  const indices = new Map<Shape, number>()
  let focus: Focus | undefined
  let hover: { id: string; index: number } | undefined
  let rect: (Point & Size) | undefined
  let highlighted: Path[] = []
  const related = new Set<string>()
  let offset = 0
  const animation = new Animation((frame) => {
    if (frame) offset = frame.time * 0.045
  }, overlay)
  let point: Point = { x: 0, y: 0 }
  let lines: Path[] = []
  let dark = true,
    labels = true
  let incident: ((p: Point) => Path[]) | undefined
  let area: Point & Size = { x: 0, y: 0, width: 0, height: 0 }
  let internal: Path[] = []
  let all: ElementSpec[] = []
  let origins: Record<string, Point> = {}
  let outside: ElementSpec[] = []
  function visible(path: Path, dx = 0, dy = 0) {
    const a = path.points
    const x = area.x - dx,
      y = area.y - dy
    let left = true,
      right = true,
      top = true,
      bottom = true
    for (let i = 0; i < a.length; i += 2) {
      left &&= a[i]! < x - 24
      right &&= a[i]! > x + area.width + 24
      top &&= a[i + 1]! < y - 24
      bottom &&= a[i + 1]! > y + area.height + 24
      if (!(top || bottom || left || right)) return true
    }
    return false
  }
  const fixedLines = shape((c) => {
    for (const line of lines) {
      if (active.has(line.ref.from.table) || active.has(line.ref.to.table)) continue
      if (visible(line)) drawLine(c, line, dark, labels, false, false)
    }
  })
  edges.add(fixedLines)
  const movingLines = shape((c) => {
    if (incident) {
      c.save()
      c.translate(point.x, point.y)
      for (const line of internal)
        if (visible(line, point.x, point.y))
          drawLine(c, line, dark, labels, !!focus?.highlight, false)
      c.restore()
      for (const line of incident(point))
        if (visible(line)) drawLine(c, line, dark, labels, !!focus?.highlight, false)
      return
    }
    for (const path of highlighted) {
      if (!visible(path)) continue
      if (focus?.relationship) drawLine(c, path, dark, labels, true, false)
      else drawFlow(c, path, offset)
    }
  })
  function outlineNode(c: CanvasRenderingContext2D, id: string, neighbor: boolean) {
    const entry = nodes.get(id)
    if (!entry) return
    const p = entry.node.position()
    if (active.has(id)) {
      p.x += point.x
      p.y += point.y
    }
    const index = focus?.primary === id ? focus.column : -1
    drawSelection(c, entry.spec.box, p, neighbor, index)
  }
  let guides: Partial<Point> = {}
  let scale = 1
  let groups: Frame[] = []
  let group: Frame | undefined
  const movingFrame = shape((c) => {
    if (!group) return
    drawGroup(c, { ...group, x: group.x + point.x, y: group.y + point.y }, dark)
  })
  const outline = shape((c) => {
    for (const id of related) outlineNode(c, id, true)
    if (focus) for (const id of focus.ids) outlineNode(c, id, false)
    if (hover) {
      const entry = nodes.get(hover.id)
      if (entry) drawRow(c, entry.spec.box, entry.node.position(), hover.index)
    }
    drawGuides(c, guides, area, scale)
    if (rect) drawMarquee(c, rect)
  })
  // Paint previously culled members only when they enter the view during a drag.
  const entering = shape((c) => {
    for (const spec of outside) {
      const p = origins[spec.box.id]!
      const x = p.x + point.x,
        y = p.y + point.y
      if (
        x > area.x + area.width ||
        y > area.y + area.height ||
        x + spec.box.width < area.x ||
        y + spec.box.height < area.y
      )
        continue
      c.save()
      c.translate(x, y)
      spec.paint(c)
      c.restore()
      drawSelection(c, spec.box, { x, y }, false, -1)
    }
  })
  overlay.add(movingFrame, movingLines, moving, entering, outline)
  function refresh() {
    animation.stop()
    related.clear()
    highlighted = []
    if (!focus) return
    const { ids, relationship, highlight, animate } = focus
    for (const path of lines) {
      const { from, to, id } = path.ref
      if (relationship === id) {
        highlighted.push(path)
        continue
      }
      if (!highlight || (!ids.has(from.table) && !ids.has(to.table))) continue
      highlighted.push(path)
      if (!ids.has(from.table)) related.add(from.table)
      if (!ids.has(to.table)) related.add(to.table)
    }
    if (!active.size && animate && !relationship && highlighted.length) animation.start()
    overlay.batchDraw()
  }
  function backgroundAndLinks(frames: Frame[], paths: Path[], night: boolean, showLabels: boolean) {
    background.destroyChildren()
    groups = frames
    background.add(
      shape((c) => {
        for (const g of frames) if (g.id !== group?.id) drawGroup(c, g, night)
      }),
    )
    lines = paths
    dark = night
    labels = showLabels
    refresh()
    edges.batchDraw()
    overlay.batchDraw()
  }
  function sync(specs: ElementSpec[], positions: Record<string, Point>, view: View, size: Size) {
    scale = view.scale
    all = specs
    origins = positions
    const rect = visibleRect(view, size)
    area = rect
    const keep = new Set<string>()
    const ratio = Math.min(2, Math.ceil(devicePixelRatio * view.scale))
    let order = 0
    for (const spec of specs) {
      const { id, width, height } = spec.box
      const p = positions[id]
      if (!p) continue
      if (
        !active.has(id) &&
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
      if (!active.has(id)) {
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
  function select(next: Focus) {
    focus = next
    refresh()
  }
  function rowHover(next?: typeof hover) {
    if (hover?.id === next?.id && hover?.index === next?.index) return
    hover = next
    overlay.batchDraw()
  }
  function marquee(next?: typeof rect) {
    rect = next
    overlay.batchDraw()
  }
  function start(ids: string[], route?: typeof incident, groupId?: string) {
    group = groups.find((g) => g.id === groupId)
    if (group) background.batchDraw()
    animation.stop()
    incident = route
    point = { x: 0, y: 0 }
    for (const id of ids) {
      active.add(id)
      const node = nodes.get(id)?.node
      if (node) indices.set(node, node.zIndex())
    }
    internal = lines.filter((l) => active.has(l.ref.from.table) && active.has(l.ref.to.table))
    outside = all.filter((s) => active.has(s.box.id) && !nodes.has(s.box.id))
    for (const node of indices.keys()) node.moveTo(moving)
    if (route) edges.batchDraw()
  }
  function move(delta: Point, next: Partial<Point> = {}) {
    guides = next
    point = delta
    moving.position(delta)
    overlay.batchDraw()
  }
  function end() {
    guides = {}
    if (group) background.batchDraw()
    group = undefined
    for (const [node, index] of [...indices].sort((a, b) => a[1] - b[1])) {
      node.moveTo(elements)
      node.zIndex(Math.min(index, elements.children.length - 1))
    }
    moving.position({ x: 0, y: 0 })
    if (incident) edges.batchDraw()
    internal = []
    outside = []
    indices.clear()
    active.clear()
    incident = undefined
    refresh()
  }
  function destroy() {
    animation.stop()
    cache.clear()
    nodes.clear()
    for (const l of [overlay, elements, edges, background]) l.destroy()
  }
  return { sync, select, marquee, rowHover, backgroundAndLinks, start, move, end, destroy }
}
