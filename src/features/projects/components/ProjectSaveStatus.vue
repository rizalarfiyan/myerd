<script setup lang="ts">
import { IconCloudCheck, IconDeviceFloppy } from '@tabler/icons-vue'
import Button from 'primevue/button'
import { useProjectStore } from '../stores/project'
import { useWorkspaceSession } from '@/composables/useWorkspaceSession'
const projects = useProjectStore()
const { save } = useWorkspaceSession()
</script>
<template>
  <Button
    text
    severity="secondary"
    class="hidden gap-1.5 px-2 text-xs font-normal text-muted sm:flex"
    title="Save project (Ctrl/Cmd + S)"
    :aria-label="projects.saving"
    aria-live="polite"
    @click="save()"
  >
    <IconCloudCheck v-if="projects.saving === 'Saved locally'" :size="17" />
    <IconDeviceFloppy v-else :size="17" />
    <span class="hidden md:inline">{{ projects.saving }}</span>
  </Button>
</template>
