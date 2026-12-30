import { arrangements, type Arrangement, type LayoutInput } from '@/domain/diagram/arrange'
import { graph, extract } from './graph'

export async function arrange(mode: Arrangement, input: LayoutInput) {
  if (mode !== 'layered') return { positions: arrangements[mode](input), routes: {} }
  const { default: ELK } = await import('elkjs/lib/elk.bundled')
  const { boxes, refs, options } = input
  return extract(await new ELK().layout(graph(boxes, refs, options)))
}
