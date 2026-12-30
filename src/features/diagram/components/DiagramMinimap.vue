<script setup lang="ts">
import { IconGripHorizontal } from '@tabler/icons-vue'
import { useDiagramStore } from '../stores/diagram'
import { useMinimap } from '../composables/useMinimap'
const diagram = useDiagramStore()
const { style, size, frame, mini, start, pan, click, end, grab, move, release, reset } =
  useMinimap()
</script>
<template>
  <div class="floating touch-none overflow-hidden select-none" :style="style">
    <div
      class="flex h-[22px] cursor-grab items-center justify-center bg-panel text-muted active:cursor-grabbing"
      title="Drag to move · Double-click to reset"
      aria-label="Move minimap"
      @pointerdown.prevent="grab"
      @pointermove="move"
      @lostpointercapture="release"
      @dblclick="reset"
    >
      <IconGripHorizontal :size="16" />
    </div>
    <svg
      class="cursor-crosshair touch-none active:cursor-grabbing"
      :width="size.width"
      :height="size.height"
      @pointerdown.prevent="start"
      @pointermove="pan"
      @pointerup="click"
      @lostpointercapture="end"
      aria-label="Minimap"
    >
      <g :transform="`translate(${mini.x} ${mini.y}) scale(${mini.scale})`">
        <polyline
          v-for="line in diagram.previewLines"
          :key="line.id"
          :points="line.points.join(' ')"
          fill="none"
          stroke="#74869f"
          vector-effect="non-scaling-stroke"
          stroke-width=".65"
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
          :x="frame.x"
          :y="frame.y"
          :width="frame.width"
          :height="frame.height"
          stroke="var(--p-primary-color)"
          fill="var(--p-primary-color)"
          fill-opacity=".045"
          vector-effect="non-scaling-stroke"
          stroke-width="1.5"
        />
      </g>
    </svg>
  </div>
</template>
