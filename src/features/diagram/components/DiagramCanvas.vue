<script setup lang="ts">
import { defineAsyncComponent, ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { gridStep } from '@/domain/diagram/snapping'
import { Stage } from 'vue-konva'
import { useViewportStore } from '../stores/viewport'
import { useCanvasNavigation } from '../composables/useCanvasNavigation'
import { useCanvasInteraction } from '../composables/useCanvasInteraction'
import { useCanvasScene } from '../composables/useCanvasScene'
import { useCanvasShortcuts } from '../composables/useCanvasShortcuts'
const DiagramNotePopover = defineAsyncComponent(() => import('./DiagramNotePopover.vue'))
const emit = defineEmits<{ (event: 'search' | 'help'): void }>()
const el = ref<HTMLElement>()
const viewport = useViewportStore()
const view = computed(() => viewport.view)
const { resize } = useCanvasNavigation()
const { stageRef, scene } = useCanvasScene()
const { cursor, space, wheel, down, move, end, cancel, note, keep, doubleClick, leave, escape } =
  useCanvasInteraction(el, scene)
useCanvasShortcuts(el, space, emit)

const gridStyle = computed(() => {
  const { x, y, scale } = view.value
  const size = gridStep(scale) * scale
  const step = size + 'px'
  return {
    backgroundPosition: x - size / 2 + 'px ' + (y - size / 2) + 'px',
    backgroundSize: step + ' ' + step,
    cursor: cursor.value,
  }
})
const stage = computed(() => ({
  ...viewport.size,
  x: view.value.x,
  y: view.value.y,
  scaleX: view.value.scale,
  scaleY: view.value.scale,
  listening: false,
}))
const observer = new ResizeObserver(([entry]) => {
  const { width, height } = entry!.contentRect
  if (width && height) resize({ width, height })
})
onMounted(() => observer.observe(el.value!))
onBeforeUnmount(() => observer.disconnect())
defineExpose({ focus: () => el.value?.focus() })
</script>
<template>
  <div
    ref="el"
    tabindex="0"
    aria-label="Diagram canvas"
    class="absolute inset-0 touch-none overflow-hidden bg-workspace select-none focus:outline-none"
    :class="{ 'canvas-grid': viewport.grid }"
    :style="gridStyle"
    @keyup.space="space = false"
    @blur="space = false"
    @pointerdown.prevent="down"
    @dblclick="doubleClick"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="cancel"
    @pointerleave="leave"
    @keydown.esc="escape"
    @lostpointercapture="cancel"
    @wheel.prevent="wheel"
  >
    <Stage v-if="viewport.size.width" ref="stageRef" :config="stage" />
    <DiagramNotePopover
      v-if="note && el"
      :canvas="el"
      :note="note"
      @dismiss="escape"
      @keep="keep"
      @leave="leave"
    />
  </div>
</template>
