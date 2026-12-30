import type { Positions, Point, Size, View, Table, Relation } from './model'

export const header = 42,
  row = 29
export type Box = Size & { id: string }
export type Path = { id: string; ref: Relation; points: number[]; left: boolean; right: boolean }
export function measure(t: Table, width: (text: string) => number): Box {
  return {
    id: t.id,
    width: Math.ceil(
      Math.max(
        222,
        width(t.name) + 86,
        ...t.columns.map((c) => width(c.name) + width(c.type) + 72),
      ),
    ),
    height: header + row * t.columns.length + 14,
  }
}

export function reconcile(boxes: Box[], old: Positions, space: number) {
  const next: Positions = {}
  let edge = 0
  for (const box of boxes) {
    const p = old[box.id]
    if (!p) continue
    next[box.id] = { ...p }
    edge = Math.max(edge, p.x + box.width + space)
  }
  let x = edge,
    y = 0,
    count = 0,
    w = 0
  const limit = Math.ceil(Math.sqrt(boxes.length))
  for (const box of boxes) {
    if (next[box.id]) continue
    if (count === limit) {
      x += w + space
      y = 0
      count = 0
      w = 0
    }
    next[box.id] = { x, y }
    w = Math.max(w, box.width)
    y += box.height + space
    count++
  }
  return next
}
export function bounds(boxes: Box[], pos: Positions, paths: Path[] = []) {
  let x = Infinity,
    y = Infinity,
    r = -Infinity,
    b = -Infinity
  function add(a: number, c: number) {
    x = Math.min(x, a)
    y = Math.min(y, c)
    r = Math.max(r, a)
    b = Math.max(b, c)
  }
  for (const box of boxes) {
    const p = pos[box.id]
    if (p) {
      add(p.x, p.y)
      add(p.x + box.width, p.y + box.height)
    }
  }
  for (const path of paths)
    for (let i = 0; i < path.points.length; i += 2) add(path.points[i]!, path.points[i + 1]!)
  return Number.isFinite(x)
    ? { x, y, width: r - x, height: b - y }
    : { x: 0, y: 0, width: 1, height: 1 }
}
export function fit(rect: Point & Size, size: Size, pad = 38, vertical = pad): View {
  const scale = Math.max(
    0.0001,
    Math.min(1.12, (size.width - pad * 2) / rect.width, (size.height - vertical * 2) / rect.height),
  )
  return {
    scale,
    x: (size.width - rect.width * scale) / 2 - rect.x * scale,
    y: (size.height - rect.height * scale) / 2 - rect.y * scale,
  }
}
export function zoom(v: View, point: Point, value: number) {
  const scale = Math.min(3, Math.max(0.0001, value))
  return {
    scale,
    x: point.x - ((point.x - v.x) * scale) / v.scale,
    y: point.y - ((point.y - v.y) * scale) / v.scale,
  }
}
export const anchor = (index: number) => header + 7 + row * (index + 0.5)
export function paths(
  boxes: Box[],
  pos: Positions,
  refs: Relation[],
  routes: Record<string, number[]> = {},
): Path[] {
  const nodes = new Map(boxes.map((b) => [b.id, b]))
  const lanes = new Map<string, number>()
  return refs.flatMap((ref) =>
    ref.from.rows.map((a, i) => {
      const id = ref.id + '#' + i
      const f = nodes.get(ref.from.table)!,
        t = nodes.get(ref.to.table)!
      const p = pos[f.id]!,
        q = pos[t.id]!
      const start = p.y + anchor(a),
        end = q.y + anchor(ref.to.rows[i]!)
      const pair = [f.id, t.id].sort().join('|')
      const offset = (lanes.get(pair) ?? 0) * 10
      lanes.set(pair, offset / 10 + 1)
      const overlap = p.x + f.width + 34 > q.x && q.x + t.width + 34 > p.x
      const left = overlap ? p.x <= 0 : p.x > q.x
      const right = overlap ? left : !left
      const x1 = p.x + (left ? 0 : f.width),
        x2 = q.x + (right ? 0 : t.width)
      const mid = overlap
        ? left
          ? Math.min(x1, x2) - 30 - offset
          : Math.max(x1, x2) + 30 + offset
        : (x1 + x2) / 2 + offset
      // A cached route remains usable only while both row anchors still match.
      const points = routes[id]
      const route =
        points &&
        points[1] === start &&
        points.at(-1) === end &&
        (points[0] === p.x || points[0] === p.x + f.width) &&
        (points.at(-2) === q.x || points.at(-2) === q.x + t.width)
          ? points
          : undefined
      return {
        id,
        ref,
        left: route ? route[0] === p.x : left,
        right: route ? route.at(-2) === q.x : right,
        points: route ?? [x1, start, mid, start, mid, end, x2, end],
      }
    }),
  )
}
