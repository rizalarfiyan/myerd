import { avoidPins } from '@/domain/diagram/pinning'
import { arrangements, type Arrangement, type LayoutInput } from '@/domain/diagram/arrange'
import { graph, extract } from './graph'

async function calculate(mode: Arrangement, input: LayoutInput) {
  if (mode !== 'layered') return { positions: arrangements[mode](input), routes: {} }
  const { default: ELK } = await import('elkjs/lib/elk.bundled')
  const { boxes, refs, options } = input
  return extract(await new ELK().layout(graph(boxes, refs, options)))
}

export async function arrange(mode: Arrangement, input: LayoutInput) {
  if (!input.pins?.length) return calculate(mode, input)
  const locked = new Set(input.pins.map((p) => p.id))
  const boxes = input.boxes.filter((b) => !locked.has(b.id))
  const refs = input.refs.filter((r) => !locked.has(r.from.table) && !locked.has(r.to.table))
  const groups = input.groups.map((ids) => ids.filter((id) => !locked.has(id)))
  const result = boxes.length
    ? await calculate(mode, { ...input, boxes, refs, groups })
    : { positions: {} }
  const positions = avoidPins(boxes, result.positions, input.pins, input.options.spacing)
  const tables = new Set(input.boxes.map((b) => b.id))
  for (const pin of input.pins) if (!tables.has(pin.id)) delete positions[pin.id]
  return { positions, routes: {} }
}
