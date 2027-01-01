<script setup lang="ts">
import Button from 'primevue/button'
import type { Component } from 'vue'
withDefaults(
  defineProps<{ label: string; shortcut?: string; icon: Component; active?: boolean }>(),
  {
    active: undefined,
  },
)
</script>
<template>
  <Button
    v-tooltip.bottom="{ value: shortcut ? label + ' (' + shortcut + ')' : label, showDelay: 500 }"
    type="button"
    text
    severity="secondary"
    :title="label"
    :aria-label="label"
    :aria-pressed="active"
    class="size-8 rounded-lg p-0"
    :class="active && 'bg-primary/15 text-primary hover:bg-primary/20'"
  >
    <component :is="icon" :size="18" aria-hidden="true" />
  </Button>
</template>
