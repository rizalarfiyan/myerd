<script setup lang="ts">
import {
  onMounted,
  onBeforeUnmount,
  ref,
  computed,
  nextTick,
  defineAsyncComponent,
  toRaw,
} from 'vue'
import {
  Database,
  ChevronDown,
  CloudCheck,
  Undo2,
  Redo2,
  Sun,
  Moon,
  Upload,
  Download,
  Settings2,
  Search,
  CodeXml,
  PanelLeftClose,
  PanelLeftOpen,
  CircleCheck,
  TriangleAlert,
  Table2,
  Waypoints,
  List,
  FileCode2,
  Image,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  HardDrive,
  Copy,
} from 'lucide-vue-next'
import Diagram from './features/DiagramCanvas.vue'
import { useWorkspace } from './stores/workspace'
import { project } from './domain/model'
import { parseSource } from './services/parse-client'
import { download, readText } from './services/files'
const Editor = defineAsyncComponent(() => import('./features/SchemaEditor.vue'))
const w = useWorkspace()
const editor = ref<InstanceType<typeof Editor>>()
const diagram = ref<InstanceType<typeof Diagram>>()
const line = ref(1),
  col = ref(1)
const menu = ref(''),
  modal = ref(''),
  name = ref(''),
  dialog = ref<HTMLDialogElement>(),
  file = ref<HTMLInputElement>()
const split = ref(32),
  hidden = ref(false),
  limit = ref(w.limit),
  delay = ref(w.delay)
const options = ref({ ...w.active.options })
const stale = computed(() => !!w.error && !!w.schema.tables.length)
function toggle(which: string) {
  menu.value = menu.value === which ? '' : which
}
function show(which: string) {
  menu.value = ''
  modal.value = which
  name.value =
    which === 'New project'
      ? ''
      : which === 'Duplicate project'
        ? w.active.name + ' copy'
        : w.active.name
  options.value = { ...w.active.options }
  limit.value = w.limit
  delay.value = w.delay
  dialog.value?.showModal()
  nextTick(() => dialog.value?.querySelector('input')?.select())
}
function close() {
  dialog.value?.close()
  modal.value = ''
}
async function submit() {
  switch (modal.value) {
    case 'Rename project':
      w.active.name = name.value.trim()
      w.dirty()
      break
    case 'New project':
      await w.switchTo(project(name.value.trim()))
      break
    case 'Duplicate project':
      await w.switchTo({
        ...structuredClone(toRaw(w.active)),
        id: crypto.randomUUID(),
        name: name.value.trim(),
        created: Date.now(),
      })
      break
    case 'Delete project':
      await w.remove()
      break
    case 'Settings':
      w.invalidate()
      w.active.options = { ...options.value }
      w.limit = limit.value
      w.delay = delay.value
      w.preferences()
      w.dirty()
      break
    case 'Export last valid diagram':
      await output(true, true)
  }
  close()
}
async function output(image = false, confirm = false) {
  menu.value = ''
  try {
    if (!image)
      download(
        new Blob([w.active.source], { type: 'text/plain;charset=utf-8' }),
        w.active.name + '.dbml',
      )
    else if (stale.value && !confirm) show('Export last valid diagram')
    else await diagram.value?.png()
  } catch {
    w.issue = 'Export failed. Try again.'
  }
}
async function importFile() {
  const f = file.value?.files?.[0]
  if (!f) return
  file.value!.value = ''
  try {
    const source = await readText(f, w.limit)
    const result = await parseSource(source)
    if (result.error) throw new Error('Line ' + result.error.line + ' · ' + result.error.message)
    await w.switchTo(project(f.name.replace(/\.dbml$/i, '') || 'Imported project', source))
  } catch (e) {
    w.issue = 'Import failed. ' + (e instanceof Error ? e.message : 'Check your file.')
  }
}
function key(e: KeyboardEvent) {
  if (e.key === 'Escape') menu.value = ''
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault()
    void w.save()
  }
}
function resize(value: number) {
  split.value = Math.max(24, Math.min(65, value))
}
function startResize(e: PointerEvent) {
  const splitter = e.currentTarget as HTMLElement
  splitter.setPointerCapture(e.pointerId)
  splitter.onpointermove = (event) => resize((100 * event.clientX) / innerWidth)
  splitter.onlostpointercapture = () => (splitter.onpointermove = null)
}
function beforeLeave(e: BeforeUnloadEvent) {
  if (w.ready && w.saving !== 'Saved locally') {
    void w.save()
    e.preventDefault()
  }
}
onMounted(() => {
  void w.start()
  window.addEventListener('keydown', key)
  window.addEventListener('beforeunload', beforeLeave)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', key)
  window.removeEventListener('beforeunload', beforeLeave)
})
</script>
<template>
  <main :class="{ light: !w.dark }" @click="menu = ''">
    <header class="flex items-center">
      <div class="brand flex items-center"><img src="/mark.svg" alt="" width="31" />MyERD</div>
      <i />
      <div class="relative">
        <button class="project" title="Projects" @click.stop="toggle('projects')">
          <Database /><b>{{ w.active.name }}</b><ChevronDown :size="14" />
        </button>
        <div v-if="menu === 'projects'" class="menu">
          <button @click="show('New project')"><Plus />New project</button>
          <button @click="show('Rename project')"><Pencil />Rename project</button>
          <button @click="show('Duplicate project')"><Copy />Duplicate project</button>
          <button class="danger" @click="show('Delete project')"><Trash2 />Delete project</button>
          <small>Local projects</small>
          <button
            v-for="p in [w.active, ...w.projects.filter((p) => p.id !== w.active.id)]"
            :key="p.id"
            @click="p.id !== w.active.id && w.switchTo(p)"
          >
            <HardDrive /><b>{{ p.name }}</b><Check v-if="p.id === w.active.id" />
          </button>
        </div>
      </div>
      <button
        class="saved"
        aria-live="polite"
        title="Save project (Ctrl/Cmd + S)"
        @click="w.save()"
      >
        <CloudCheck v-if="w.saving === 'Saved locally'" /><HardDrive v-else /><span>{{
          w.saving
        }}</span>
      </button>
      <div class="spacer" />
      <button class="history" title="Undo" @click="editor?.action('undo')"><Undo2 /></button>
      <button class="history" title="Redo" @click="editor?.action('redo')"><Redo2 /></button>
      <i />
      <button title="Settings" @click="show('Settings')"><Settings2 /></button>
      <button
        title="Switch theme"
        @click="
          w.dark = !w.dark;
          w.preferences()
        "
      >
        <Sun v-if="w.dark" /><Moon v-else />
      </button>
      <i />
      <button class="outlined" title="Import DBML" @click="file?.click()">
        <Upload /><span>Import</span>
      </button>
      <input hidden type="file" ref="file" accept=".dbml,.txt" @change="importFile" />
      <div class="relative">
        <button class="primary" @click.stop="toggle('export')">
          <Download />Export<ChevronDown :size="14" />
        </button>
        <div class="menu right" v-if="menu === 'export'">
          <button @click="output()"><FileCode2 />DBML source</button>
          <button :disabled="!w.boxes.length || w.parsing" @click="output(true)">
            <Image />PNG image
          </button>
        </div>
      </div>
    </header>
    <div class="workspace flex">
      <aside v-show="!hidden" :style="{ width: split + '%' }">
        <div class="tabs flex items-center">
          <div class="tab flex items-center"><CodeXml />schema.dbml</div>
          <div class="spacer" />
          <button title="Search and replace" @click="editor?.action('actions.find')">
            <Search />
          </button>
          <button title="Hide editor" @click="hidden = true"><PanelLeftClose /></button>
        </div>
        <Editor
          v-if="w.ready"
          :key="w.session"
          ref="editor"
          @cursor="
            (l, c) => {
              line = l
              col = c
            }
          "
        />
        <button class="error" role="alert" v-if="w.error" @click="editor?.jump()">
          <TriangleAlert />Line {{ w.error.line }} · {{ w.error.message }}
        </button>
        <div class="status flex items-center">
          <span v-if="w.parsing">Parsing…</span>
          <span v-else-if="w.error" class="danger">Invalid DBML</span>
          <span v-else class="valid"><CircleCheck />Valid DBML</span>
          <div class="spacer" />
          Ln {{ line }}, Col {{ col }}<i />DBML
        </div>
      </aside>
      <div
        v-if="!hidden"
        role="separator"
        title="Resize editor"
        tabindex="0"
        aria-orientation="vertical"
        class="resize"
        @pointerdown.prevent="startResize"
        @keydown.left="resize(split - 2)"
        @keydown.right="resize(split + 2)"
      />
      <section class="rightpane">
        <button v-if="hidden" class="floating reveal" title="Show editor" @click="hidden = false">
          <PanelLeftOpen />
        </button>
        <Diagram ref="diagram" @settings="show('Settings')" />
        <div v-if="stale || w.schema.warning" class="notice">
          {{ stale ? 'Showing last valid diagram' : w.schema.warning }}
        </div>
        <footer class="status flex items-center">
          <span
            ><Table2 />{{ w.boxes.length }} {{ w.boxes.length === 1 ? 'table' : 'tables' }}</span
          >
          <span
            ><Waypoints />{{ w.schema.refs.length }}
            {{ w.schema.refs.length === 1 ? 'relationship' : 'relationships' }}</span
          >
          <span
            ><List />{{ w.schema.enums.length }}
            {{ w.schema.enums.length === 1 ? 'enum' : 'enums' }}</span
          >
          <div class="spacer" />
          <button v-if="w.layout" @click="w.arrange()">{{ w.layout }}</button>
          <span v-else class="local"><em />Local workspace</span>
        </footer>
      </section>
    </div>
    <button v-if="w.issue" role="alert" class="toast" @click="w.issue = ''">
      {{ w.issue }}<X />
    </button>
    <dialog ref="dialog" @cancel="close">
      <form @submit.prevent="submit">
        <div class="flex items-center">
          <h2>{{ modal }}</h2>
          <div class="spacer" />
          <button type="button" title="Close" @click="close"><X /></button>
        </div>
        <template v-if="modal === 'Settings'">
          <label
            >Layout direction<select v-model="options.direction">
              <option v-for="d in ['RIGHT', 'DOWN', 'LEFT', 'UP']" :key="d">{{ d }}</option>
            </select></label
          >
          <label
            >Node spacing (px)<input
              type="number"
              min="12"
              max="500"
              v-model.number="options.spacing"
              required
          /></label>
          <label
            >Layer spacing (px)<input
              type="number"
              min="32"
              max="600"
              v-model.number="options.gap"
              required
          /></label>
          <label
            >Padding (px)<input
              type="number"
              min="0"
              max="300"
              v-model.number="options.padding"
              required
          /></label>
          <label
            >Parsing delay (ms)<input
              type="number"
              min="300"
              max="500"
              v-model.number="delay"
              required
          /></label>
          <label
            >Import limit (MB)<input type="number" min="1" max="50" v-model.number="limit" required
          /></label>
          <p>
            Use Auto layout to apply layout changes. Projects stay in this browser. Export DBML
            before clearing site data.
          </p>
        </template>
        <p v-else-if="modal === 'Delete project'">
          Delete “{{ w.active.name }}” from this browser? This cannot be undone.
        </p>
        <p v-else-if="modal === 'Export last valid diagram'">
          The current DBML has errors. The PNG will show the previous valid schema.
        </p>
        <label v-else
          >Project name<input
            v-model="name"
            required
            pattern=".*\S.*"
            maxlength="100"
            placeholder="Untitled"
            autofocus
        /></label>
        <div class="flex justify-end gap-2">
          <button type="button" @click="close">Cancel</button>
          <button class="primary" :class="{ red: modal === 'Delete project' }">
            {{
              modal === 'Settings'
                ? 'Save settings'
                : modal === 'Export last valid diagram'
                  ? 'Export PNG'
                  : modal === 'New project'
                    ? 'Create project'
                    : modal
            }}
          </button>
        </div>
      </form>
    </dialog>
  </main>
</template>
