<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Stage, Layer, Shape } from 'vue-konva'
import type { Context } from 'konva/lib/Context'
import {
  Minus,
  Plus,
  Scan,
  Maximize,
  Hand,
  MousePointer2,
  Workflow,
  Map,
  Grid3X3,
  Tags,
  ChevronDown,
  Table2,
} from 'lucide-vue-next'
import { useWorkspace } from '../stores/workspace'
import { zoom, fit, paths } from '../domain/geometry'
import type { Point } from '../domain/model'
import { drawLine, drawTable, colors } from './paint'
import { download } from '../services/files'
const emit = defineEmits<{ settings: [] }>()
const w = useWorkspace()
const el = ref<HTMLElement>()
const space = ref(false)
const hover = ref(false)
const view = computed(() => w.active.view)
const stage = computed(() => ({
  ...w.size,
  x: view.value.x,
  y: view.value.y,
  scaleX: view.value.scale,
  scaleY: view.value.scale,
  listening: false,
}))
const mini = computed(() => fit(w.extent, { width: 144, height: 94 }, 10))
const preview = ref<{ id: string; point: Point }>()
const positions = computed(() =>
  preview.value
    ? { ...w.active.positions, [preview.value.id]: preview.value.point }
    : w.active.positions,
)
const lines = computed(() =>
  preview.value ? paths(w.boxes, positions.value, w.schema.refs, w.routes) : w.lines,
)
const color = (id: string, i: number) => colors[(w.active.colors[id] ?? i) % colors.length]!
const tables = computed(() =>
  w.boxes.map((b, i) => {
    const t = w.schema.tables[i]!,
      p = positions.value[t.id]!,
      dark = w.dark,
      selected = w.selected === t.id,
      accent = color(t.id, i)
    return {
      id: b.id,
      sceneFunc: (ctx: Context) => drawTable(ctx._context, t, b, p, accent, dark, selected, false),
      listening: false,
    }
  }),
)
const edges = computed(() => {
  const data = lines.value,
    dark = w.dark,
    labels = w.active.labels,
    selected = w.selected
  return {
    sceneFunc: (ctx: Context) => {
      for (const line of data)
        drawLine(ctx._context, line, dark, labels, selected === line.ref.id, false)
    },
    listening: false,
  }
})
const observer = new ResizeObserver(([entry]) => {
  const { width, height } = entry!.contentRect
  if (width && height) w.resize({ width, height })
})
onMounted(() => observer.observe(el.value!))
onBeforeUnmount(() => observer.disconnect())
function pointer(e: MouseEvent) {
  const r = el.value!.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}
function world(e: MouseEvent) {
  const p = pointer(e),
    v = view.value
  return { x: (p.x - v.x) / v.scale, y: (p.y - v.y) / v.scale }
}
function hit(p: Point) {
  return w.boxes
    .slice()
    .reverse()
    .find((b) => {
      const t = positions.value[b.id]!
      return p.x >= t.x && p.y >= t.y && p.x <= t.x + b.width && p.y <= t.y + b.height
    })
}
function edge(p: Point) {
  const margin = 7 / view.value.scale
  return w.lines.find(({ points: a }) => {
    for (let i = 2; i < a.length; i += 2) {
      if (
        p.x >= Math.min(a[i - 2]!, a[i]!) - margin &&
        p.x <= Math.max(a[i - 2]!, a[i]!) + margin &&
        p.y >= Math.min(a[i - 1]!, a[i + 1]!) - margin &&
        p.y <= Math.max(a[i - 1]!, a[i + 1]!) + margin
      )
        return true
    }
    return false
  })
}
let drag: { id: string; start: Point; origin: Point; session: number } | undefined
function down(e: PointerEvent) {
  if (e.button > 1 || !e.isPrimary) return
  el.value!.focus()
  const pan = w.pan || space.value || e.button === 1
  const p = world(e),
    box = pan ? undefined : hit(p)
  if (!pan) w.selected = box?.id ?? edge(p)?.ref.id ?? ''
  if (!pan && !box && e.pointerType !== 'touch') return
  if (box) w.invalidate()
  el.value!.setPointerCapture(e.pointerId)
  drag = {
    id: box?.id ?? '',
    session: w.session,
    start: pointer(e),
    origin: box ? positions.value[box.id]! : view.value,
  }
}
function move(e: PointerEvent) {
  if (!drag) {
    hover.value = !!hit(world(e))
    return
  }
  if (drag.session !== w.session) return
  const p = pointer(e),
    s = drag.id ? view.value.scale : 1
  const point = {
    x: drag.origin.x + (p.x - drag.start.x) / s,
    y: drag.origin.y + (p.y - drag.start.y) / s,
  }
  if (drag.id) preview.value = { point, id: drag.id }
  else w.viewport({ ...point, scale: view.value.scale })
}
function end() {
  if (drag?.session === w.session && preview.value && w.active.positions[preview.value.id])
    w.move(preview.value.id, preview.value.point)
  preview.value = undefined
  drag = undefined
}
function zoomBy(factor: number, center = { x: w.size.width / 2, y: w.size.height / 2 }) {
  w.viewport(zoom(view.value, center, view.value.scale * factor))
}
function key(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  switch (e.key.toLowerCase()) {
    case ' ':
      space.value = true
      break
    case 'f':
      w.fitAll()
      break
    case '0':
      zoomBy(1 / view.value.scale)
      break
    case '+':
    case '=':
      zoomBy(1.15)
      break
    case '-':
      zoomBy(1 / 1.15)
      break
    case 'escape':
      w.selected = ''
      break
    default:
      return
  }
  e.preventDefault()
}
function jump(e: MouseEvent) {
  const rect = (e.currentTarget as Element).getBoundingClientRect()
  const { x, y, scale } = mini.value
  const ratio = 144 / rect.width
  const s = view.value.scale
  w.viewport({
    x: w.size.width / 2 - (((e.clientX - rect.left) * ratio - x) * s) / scale,
    y: w.size.height / 2 - (((e.clientY - rect.top) * ratio - y) * s) / scale,
    scale: s,
  })
}
function toggle(k: 'mini' | 'grid' | 'labels') {
  w.active[k] = !w.active[k]
  w.dirty()
}
async function png() {
  const b = w.extent,
    canvas = document.createElement('canvas')
  const scale = Math.min(2, 8192 / (b.width + 80), 8192 / (b.height + 80))
  canvas.width = Math.ceil((b.width + 80) * scale)
  canvas.height = Math.ceil((b.height + 80) * scale)
  const c = canvas.getContext('2d')!
  c.fillStyle = w.dark ? '#10131b' : '#f7f9fc'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.scale(scale, scale)
  c.translate(40 - b.x, 40 - b.y)
  w.lines.forEach((line) => drawLine(c, line, w.dark, w.active.labels))
  w.boxes.forEach((box, i) =>
    drawTable(c, w.schema.tables[i]!, box, w.active.positions[box.id]!, color(box.id, i), w.dark),
  )
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
  if (!blob) throw new Error('Could not generate image')
  download(blob, w.active.name + '.png')
}
async function documentFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await el.value?.parentElement?.requestFullscreen()
  } catch {
    w.issue = 'Fullscreen unavailable'
  }
}
defineExpose({ png })
</script>
<template>
  <section class="diagram">
    <div
      ref="el"
      tabindex="0"
      aria-label="Diagram canvas"
      class="canvas"
      :class="{ gridbg: w.active.grid }"
      :style="{
        backgroundPosition: view.x + 'px ' + view.y + 'px',
        backgroundSize:
          Math.max(10, 22 * view.scale) + 'px ' + Math.max(10, 22 * view.scale) + 'px',
        cursor: w.pan || space ? 'grab' : hover ? 'move' : 'default',
      }"
      @keydown="key"
      @keyup.space="space = false"
      @blur="space = false"
      @pointerdown.prevent="down"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="end"
      @lostpointercapture="end"
      @wheel.prevent="zoomBy(Math.exp(-$event.deltaY * 0.0015), pointer($event))"
    >
      <Stage v-if="w.size.width" :config="stage">
        <Layer><Shape :config="edges" /></Layer>
        <Layer><Shape v-for="config in tables" :key="config.id" :config="config" /></Layer>
      </Stage>
    </div>
    <div class="floating tools flex items-center">
      <button
        title="Select"
        :aria-pressed="!w.pan"
        @click="
          w.pan = false;
          el?.focus()
        "
      >
        <MousePointer2 />
      </button>
      <button
        title="Pan"
        :aria-pressed="w.pan"
        @click="
          w.pan = true;
          el?.focus()
        "
      >
        <Hand />
      </button>
      <i />
      <button
        :disabled="!w.boxes.length || !!w.error || w.parsing"
        title="Auto layout"
        @click="w.arrange()"
      >
        <Workflow /><span>Auto layout</span>
      </button>
      <button title="Layout settings" @click="emit('settings')"><ChevronDown :size="14" /></button>
      <i />
      <button title="Toggle grid" :aria-pressed="w.active.grid" @click="toggle('grid')">
        <Grid3X3 />
      </button>
      <button title="Relationship labels" :aria-pressed="w.active.labels" @click="toggle('labels')">
        <Tags />
      </button>
      <button title="Toggle minimap" :aria-pressed="w.active.mini" @click="toggle('mini')">
        <Map />
      </button>
    </div>
    <div v-if="!w.boxes.length" class="empty">
      <Table2 :size="32" />{{
        w.parsing ? 'Reading schema…' : 'Add a table in the editor to begin'
      }}
    </div>
    <div class="floating zoom flex items-center">
      <button title="Zoom out" @click="zoomBy(1 / 1.15)"><Minus /></button>
      <button class="percent" title="Reset viewport" @click="w.reset()">
        {{ view.scale < 0.01 ? (view.scale * 100).toFixed(2) : Math.round(view.scale * 100) }}%
      </button>
      <button title="Zoom in" @click="zoomBy(1.15)"><Plus /></button><i />
      <button title="Fit to screen (F)" @click="w.fitAll()"><Scan /></button>
    </div>
    <button class="floating fullscreen" title="Fullscreen" @click="documentFullscreen">
      <Maximize />
    </button>
    <svg
      v-if="w.active.mini && w.boxes.length"
      class="floating mini"
      width="144"
      height="94"
      @click="jump"
      aria-label="Minimap"
    >
      <g :transform="`translate(${mini.x} ${mini.y}) scale(${mini.scale})`">
        <polyline
          v-for="line in lines"
          :key="line.id"
          :points="line.points.join(' ')"
          fill="none"
          stroke="#74869f"
          stroke-width="6"
        />
        <rect
          v-for="(box, i) in w.boxes"
          :key="box.id"
          :x="positions[box.id]?.x"
          :y="positions[box.id]?.y"
          :width="box.width"
          :height="box.height"
          :fill="color(box.id, i)"
          fill-opacity=".65"
          rx="12"
        />
        <rect
          :x="-view.x / view.scale"
          :y="-view.y / view.scale"
          :width="w.size.width / view.scale"
          :height="w.size.height / view.scale"
          stroke="var(--accent)"
          fill="var(--accent)"
          fill-opacity=".045"
          stroke-width="7"
        />
      </g>
    </svg>
  </section>
</template>
