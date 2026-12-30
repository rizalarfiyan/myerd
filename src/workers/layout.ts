import type { ElkNode } from 'elkjs/lib/elk.bundled'
import ELK from 'elkjs/lib/elk.bundled'
import { extract } from '../services/layout/graph'
const elk = new ELK()
self.onmessage = async ({ data: { graph, ...token } }) => {
  const start = performance.now()
  try {
    const result = extract(await elk.layout(graph as ElkNode))
    self.postMessage({ ...token, ...result, duration: performance.now() - start })
  } catch {
    self.postMessage({ ...token, error: 'Layout failed', duration: performance.now() - start })
  }
}
