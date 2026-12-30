<script setup lang="ts">
import { computed } from 'vue'
import { useViewportStore } from '../stores/viewport'
import { useDiagramStore } from '../stores/diagram'
import { useCanvasNavigation } from '../composables/useCanvasNavigation'
import { fit } from '@/domain/diagram/geometry'
const diagram = useDiagramStore(),
  viewport = useViewportStore()
const { navigate } = useCanvasNavigation()
const mini = computed(() => fit(diagram.extent, { width: 144, height: 94 }, 10))
function jump(e: MouseEvent) {
  const rect = (e.currentTarget as Element).getBoundingClientRect()
  const { x, y, scale } = mini.value
  const ratio = 144 / rect.width
  const s = viewport.view.scale
  navigate({
    x: viewport.size.width / 2 - (((e.clientX - rect.left) * ratio - x) * s) / scale,
    y: viewport.size.height / 2 - (((e.clientY - rect.top) * ratio - y) * s) / scale,
    scale: s,
  })
}
</script>
<template>
  <svg
    class="floating bottom-4 right-4 hidden origin-bottom-right cursor-crosshair lg:block [@media(max-height:800px)]:scale-70"
    width="144"
    height="94"
    @click="jump"
    aria-label="Minimap"
  >
    <g :transform="`translate(${mini.x} ${mini.y}) scale(${mini.scale})`">
      <polyline
        v-for="line in diagram.previewLines"
        :key="line.id"
        :points="line.points.join(' ')"
        fill="none"
        stroke="#74869f"
        stroke-width="6"
      />
      <rect
        v-for="{ box, color } in diagram.tables"
        :key="box.id"
        :x="diagram.visiblePositions[box.id]?.x"
        :y="diagram.visiblePositions[box.id]?.y"
        :width="box.width"
        :height="box.height"
        :fill="color"
        fill-opacity=".65"
        rx="12"
      />
      <rect
        :x="-viewport.view.x / viewport.view.scale"
        :y="-viewport.view.y / viewport.view.scale"
        :width="viewport.size.width / viewport.view.scale"
        :height="viewport.size.height / viewport.view.scale"
        stroke="var(--p-primary-color)"
        fill="var(--p-primary-color)"
        fill-opacity=".045"
        stroke-width="7"
      />
    </g>
  </svg>
</template>
