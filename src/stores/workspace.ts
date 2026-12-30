import { computed, ref, shallowRef, toRaw } from 'vue'
import { defineStore } from 'pinia'
import {
  empty,
  project,
  origin,
  type Schema,
  type Project,
  type Point,
  type Size,
  type Diagnostic,
  type View,
} from '../domain/model'
import { measure, paths, bounds, reconcile, fit } from '../domain/geometry'
import { sample } from '../domain/sample'
import { load, commit } from '../services/repository'
import { parseSource } from '../services/parse-client'
import { graph, type extract } from '../services/layout'

function example() {
  const p = project('E-commerce', sample)
  const names = ['users', 'orders', 'order_items', 'addresses', 'payments', 'products']
  const coords = [
    [0, 0],
    [316, 56],
    [632, 0],
    [0, 298],
    [316, 354],
    [632, 298],
  ]
  names.forEach((n, i) => {
    const [x, y] = coords[i]!
    p.positions[JSON.stringify(['public', n])] = { x: x!, y: y! }
  })
  return p
}
export const useWorkspace = defineStore('workspace', () => {
  const active = ref(project('Untitled')),
    projects = shallowRef<Project[]>([])
  const schema = shallowRef<Schema>(empty()),
    error = ref<Diagnostic>()
  const ready = ref(false),
    saving = ref('Loading'),
    parsing = ref(false),
    layout = ref(''),
    issue = ref('')
  const size = ref<Size>({ width: 0, height: 0 }),
    selected = ref(''),
    pan = ref(false),
    dark = ref(true)
  const routes = shallowRef<Record<string, number[]>>({}),
    session = ref(0),
    delay = ref(350),
    limit = ref(5)
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = '13px Inter, sans-serif'
  const boxes = computed(() =>
    schema.value.tables.map((t) => measure(t, (s) => ctx.measureText(s).width)),
  )
  const lines = computed(() =>
    paths(boxes.value, active.value.positions, schema.value.refs, routes.value),
  )
  const extent = computed(() => bounds(boxes.value, active.value.positions, lines.value))
  let saveTimer: number,
    parseTimer: number,
    change = 0,
    revision = 0,
    request = 0,
    worker: Worker | undefined
  let pending = Promise.resolve(),
    needFit = false
  let databaseUnavailable = false,
    deleting = false
  function preferences() {
    try {
      localStorage.setItem(
        'myerd-ui',
        JSON.stringify({ dark: dark.value, delay: delay.value, limit: limit.value }),
      )
    } catch {
      issue.value = 'Unable to save preferences'
    }
  }
  function dirty() {
    change++
    saving.value = 'Unsaved'
    clearTimeout(saveTimer)
    saveTimer = window.setTimeout(save, 700)
  }
  async function save() {
    clearTimeout(saveTimer)
    if (!ready.value || deleting) return false
    const ticket = change,
      current = session.value
    const copy = structuredClone(toRaw(active.value))
    // A second copy is only useful when recovering an invalid or pending draft.
    if (copy.valid === copy.source) copy.valid = ''
    copy.updated = Date.now()
    saving.value = 'Saving…'
    let success = false
    pending = pending.then(async () => {
      try {
        if (databaseUnavailable) {
          await load()
          databaseUnavailable = false
        }
        await commit(copy)
        projects.value = [copy, ...projects.value.filter((p) => p.id !== copy.id)]
        if (ticket === change && current === session.value) saving.value = 'Saved locally'
        success = true
      } catch {
        saving.value = 'Save failed'
        issue.value =
          'Local storage unavailable or full. Export DBML or click Save failed to retry.'
      }
    })
    await pending
    return success && change === ticket
  }
  function viewport(v: View) {
    needFit = false
    active.value.view = v
    dirty()
  }
  function fitAll() {
    if (!boxes.value.length || !size.value.width) return
    const { height } = size.value
    const pad = height > 300 ? Math.min(80, height * 0.135) : 30
    viewport(fit(extent.value, size.value, 38, pad))
  }
  function resize(s: Size) {
    const old = size.value
    size.value = s
    if (needFit) fitAll()
    else if (old.width && old.height && ready.value) {
      const v = active.value.view
      viewport({ ...v, x: v.x + (s.width - old.width) / 2, y: v.y + (s.height - old.height) / 2 })
    }
  }
  function invalidate() {
    request++
    layout.value = ''
    worker?.terminate()
    worker = undefined
  }
  function move(id: string, point: Point) {
    invalidate()
    active.value.positions[id] = point
    dirty()
  }
  function arrange(initial = false) {
    if (!boxes.value.length || parsing.value || error.value) return
    invalidate()
    const id = request
    layout.value = 'Arranging…'
    const before = active.value.view
    function failed() {
      if (id !== request) return
      invalidate()
      layout.value = 'Layout failed · Retry'
    }
    try {
      worker = new Worker(new URL('../workers/layout.ts', import.meta.url), { type: 'module' })
      worker.onerror = failed
      worker.onmessage = ({ data }) => {
        if (id !== request) return
        if (
          !data ||
          data.id !== id ||
          data.revision !== revision ||
          data.session !== session.value ||
          data.project !== active.value.id
        )
          return failed()
        const result = data as ReturnType<typeof extract>
        if (
          !result.routes ||
          !boxes.value.every((b) => {
            const pt = result.positions?.[b.id]
            return pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)
          }) ||
          !Object.values(result.routes).every(
            (r) =>
              Array.isArray(r) && r.length >= 4 && r.length % 2 === 0 && r.every(Number.isFinite),
          )
        )
          return failed()
        active.value.positions = result.positions
        routes.value = result.routes
        invalidate()
        if (!initial || before === active.value.view) fitAll()
        dirty()
      }
      worker.postMessage({
        graph: graph(boxes.value, schema.value.refs, active.value.options),
        id,
        session: session.value,
        revision,
        project: active.value.id,
      })
    } catch {
      failed()
    }
  }
  function apply(snapshot: Schema) {
    const p = active.value
    const initial = snapshot.tables.length > 0 && !snapshot.tables.some((t) => p.positions[t.id])
    schema.value = snapshot
    selected.value = ''
    p.positions = reconcile(boxes.value, p.positions, p.options.spacing)
    if (initial || needFit) fitAll()
    if (initial) arrange(true)
  }
  async function validate() {
    const id = ++revision
    parsing.value = true
    const p = active.value
    const result = await parseSource(p.source)
    if (id !== revision) return
    parsing.value = false
    error.value = result.error
    if (result.schema) {
      p.valid = p.source
      apply(result.schema)
      dirty()
    }
  }
  function edit(source: string) {
    if (source === active.value.source) return
    active.value.source = source
    revision++
    invalidate()
    parsing.value = true
    clearTimeout(parseTimer)
    parseTimer = window.setTimeout(validate, delay.value)
    dirty()
  }
  async function open(p: Project, first = false) {
    revision++
    const current = ++session.value
    invalidate()
    clearTimeout(parseTimer)
    clearTimeout(saveTimer)
    schema.value = empty()
    routes.value = {}
    active.value = structuredClone(toRaw(p))
    selected.value = ''
    needFit = first
    error.value = undefined
    ready.value = true
    parsing.value = true
    dirty()
    if (p.valid && p.valid !== p.source) {
      const draft = await parseSource(p.valid)
      if (current !== session.value) return
      if (draft.schema && parsing.value) apply(draft.schema)
    }
    if (current === session.value) await validate()
  }
  async function start() {
    try {
      const prefs = JSON.parse(localStorage.getItem('myerd-ui') ?? '{}')
      dark.value = prefs.dark ?? true
      delay.value = prefs.delay ?? 350
      limit.value = prefs.limit ?? 5
    } catch {
      preferences()
    }
    try {
      const data = await load()
      projects.value = data.projects
      const p = data.projects.find((p) => p.id === data.last) ?? data.projects[0]
      await open(p ?? example(), !p)
    } catch {
      databaseUnavailable = true
      await open(example(), true)
      issue.value = 'Could not open local projects. Download your work before leaving.'
    }
  }
  async function switchTo(p: Project) {
    const token = session.value
    const saved = await save()
    if (token !== session.value || deleting) return
    if (saved) await open(p)
    else if (saving.value !== 'Save failed')
      issue.value = 'The project changed while saving. Try opening it again.'
  }
  async function remove() {
    deleting = true
    invalidate()
    revision++
    clearTimeout(parseTimer)
    clearTimeout(saveTimer)
    await pending
    const id = active.value.id
    const others = projects.value.filter((p) => p.id !== id)
    const next = others[0] ?? project('Untitled')
    try {
      if (databaseUnavailable) throw new Error()
      await commit(next, id)
      projects.value = others
      await open(next)
    } catch {
      issue.value = 'Could not delete project. Check browser storage.'
      void validate()
    } finally {
      deleting = false
    }
  }
  function reset() {
    viewport(origin())
  }
  return {
    active,
    projects,
    ready,
    schema,
    error,
    saving,
    layout,
    issue,
    parsing,
    boxes,
    lines,
    routes,
    extent,
    session,
    delay,
    limit,
    selected,
    pan,
    dark,
    size,
    dirty,
    save,
    viewport,
    fitAll,
    reset,
    move,
    resize,
    invalidate,
    arrange,
    edit,
    start,
    switchTo,
    remove,
    preferences,
  }
})
