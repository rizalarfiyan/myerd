<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { Stage, Layer, Shape } from 'vue-konva'
import { useViewportStore } from '../stores/viewport'
import { useCanvasNavigation } from '../composables/useCanvasNavigation'
import { useCanvasInteraction } from '../composables/useCanvasInteraction'
import { useCanvasScene } from '../composables/useCanvasScene'
import { useCanvasShortcuts } from '../composables/useCanvasShortcuts'
const emit = defineEmits<{ (event: 'search' | 'help'): void }>()
const el = ref<HTMLElement>()
const viewport = useViewportStore()
const view = computed(() => viewport.view)
const { resize } = useCanvasNavigation()
const { cursor, space, wheel, down, move, end } = useCanvasInteraction(el)
useCanvasShortcuts(el, space, emit)
const { tables, edges } = useCanvasScene()
const gridStyle = computed(() => {
  const { x, y, scale } = view.value
  const step = Math.max(10, 22 * scale) + 'px'
  return {
    backgroundPosition: x + 'px ' + y + 'px',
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
    @pointermove="move"
    @pointerup="end"
    @pointercancel="end"
    @lostpointercapture="end"
    @wheel.prevent="wheel"
  >
    <Stage v-if="viewport.size.width" :config="stage">
      <Layer><Shape :config="edges" /></Layer>
      <Layer><Shape v-for="config in tables" :key="config.id" :config="config" /></Layer>
    </Stage>
  </div>
</template>
