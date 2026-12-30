<script setup lang="ts">
import {
  IconCode,
  IconSearch,
  IconLayoutSidebarLeftCollapse,
  IconArrowBackUp,
  IconArrowForwardUp,
} from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
defineEmits<{ hide: []; action: [name: 'undo' | 'redo' | 'actions.find'] }>()
</script>
<template>
  <div class="flex h-11 shrink-0 items-center border-b border-line bg-panel pr-2">
    <div
      class="mr-auto flex h-full min-w-0 items-center gap-2 border-b-2 border-primary bg-editor px-3 font-medium lg:px-5"
    >
      <IconCode :size="18" class="text-primary" /><span class="truncate">schema.dbml</span>
    </div>
    <AppIconButton label="Undo" :icon="IconArrowBackUp" @click="$emit('action', 'undo')" />
    <AppIconButton label="Redo" :icon="IconArrowForwardUp" @click="$emit('action', 'redo')" />
    <AppIconButton
      label="Search and replace"
      :icon="IconSearch"
      @click="$emit('action', 'actions.find')"
    />
    <AppIconButton
      label="Hide editor"
      :icon="IconLayoutSidebarLeftCollapse"
      @click="$emit('hide')"
    />
  </div>
</template>
