import { parse, diagnostic } from '../services/parser'
self.onmessage = ({ data: { id, source } }) => {
  try {
    self.postMessage({ id, schema: parse(source) })
  } catch (e) {
    self.postMessage({ id, error: diagnostic(e) })
  }
}
