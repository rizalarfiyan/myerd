<script setup lang="ts">
import { computed } from 'vue'
import { IconMinus, IconPlus, IconFocusCentered } from '@tabler/icons-vue'
import Button from 'primevue/button'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import { useCanvasNavigation } from '../composables/useCanvasNavigation'
import { useViewportStore } from '../stores/viewport'
const { zoomBy, fitAll, reset } = useCanvasNavigation()
const viewport = useViewportStore()
const percentage = computed(() => {
  const pct = viewport.view.scale * 100
  return pct.toFixed(pct < 1 ? 2 : 0) + '%'
})
</script>
<template>
  <div class="floating bottom-4 left-4 flex items-center p-1">
    <AppIconButton :icon="IconMinus" label="Zoom out" @click="zoomBy(1 / 1.15)" />
    <Button
      text
      severity="secondary"
      title="Reset viewport"
      class="h-8 min-w-14 px-1 text-xs tabular-nums"
      :label="percentage"
      @click="reset"
    />
    <AppIconButton :icon="IconPlus" label="Zoom in" @click="zoomBy(1.15)" />
    <span class="mx-1 h-5 border-l border-line" />
    <AppIconButton :icon="IconFocusCentered" label="Fit to screen (F)" @click="fitAll" />
  </div>
</template>
