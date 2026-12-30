import { arrange } from '../services/layout/arrange'
self.onmessage = async ({ data: { mode, input, ...token } }) => {
  const start = performance.now()
  try {
    const result = await arrange(mode, input)
    self.postMessage({ ...token, ...result, duration: performance.now() - start })
  } catch {
    self.postMessage({ ...token, error: 'Layout failed', duration: performance.now() - start })
  }
}
