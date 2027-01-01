<script setup lang="ts">
import { useDiagramStore } from '../stores/diagram'
import { useMinimap } from '../composables/useMinimap'
const diagram = useDiagramStore()
const { size, frame, mini, start, pan, click, end } = useMinimap()
</script>
<template>
  <div class="floating bottom-4 right-4 touch-none overflow-hidden select-none">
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
        <rect
          v-for="g in diagram.groups"
          :key="g.id"
          :x="g.x"
          :y="g.y"
          :width="g.width"
          :height="g.height"
          :stroke="g.color"
          vector-effect="non-scaling-stroke"
          :fill="g.color"
          fill-opacity=".12"
        />
        <polyline
          v-for="line in diagram.lines"
          :key="line.id"
          :points="line.points.join(' ')"
          fill="none"
          :stroke="line.ref.color ?? '#74869f'"
          vector-effect="non-scaling-stroke"
          stroke-width=".65"
        />
        <rect
          v-for="{ box, color } in diagram.tables"
          :key="box.id"
          :x="diagram.positions[box.id]?.x"
          :y="diagram.positions[box.id]?.y"
          :width="box.width"
          :height="box.height"
          :fill="color"
          fill-opacity=".65"
          rx="12"
        />
        <rect
          v-for="card in diagram.cards"
          :key="card.id"
          :x="diagram.notePositions[card.id]?.x"
          :y="diagram.notePositions[card.id]?.y"
          :width="card.width"
          :height="card.height"
          :fill="card.note.color ?? '#ffedac'"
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
