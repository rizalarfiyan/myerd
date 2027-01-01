import EditorWorker from '../../../workers/editor.js?worker'
export function registerWorker() {
  Object.assign(self, { MonacoEnvironment: { getWorker: () => new EditorWorker() } })
}
