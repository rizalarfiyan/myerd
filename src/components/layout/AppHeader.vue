<script setup lang="ts">
import { IconAdjustmentsHorizontal, IconSun, IconMoon } from '@tabler/icons-vue'
import AppIconButton from '@/components/ui/AppIconButton.vue'
import ProjectMenu from '@/features/projects/components/ProjectMenu.vue'
import ProjectSaveStatus from '@/features/projects/components/ProjectSaveStatus.vue'
import FileActions from '@/features/import-export/components/FileActions.vue'
import { useSettingsStore } from '@/features/settings/stores/settings'

defineEmits<{ settings: [] }>()
const settings = useSettingsStore()
</script>
<template>
  <header
    class="flex h-15 shrink-0 items-center gap-1 border-b border-line bg-panel px-2 sm:h-16 sm:px-5"
  >
    <div
      class="mr-2 hidden items-center gap-2 border-r border-line pr-5 text-xl font-bold tracking-tight sm:flex"
    >
      <img src="/mark.svg" width="31" alt="" />MyERD
    </div>
    <ProjectMenu />
    <ProjectSaveStatus />
    <div class="ml-auto flex gap-1 sm:mr-3 sm:border-r sm:border-line sm:pr-3">
      <AppIconButton
        label="Settings"
        :icon="IconAdjustmentsHorizontal"
        @click="$emit('settings')"
      />
      <AppIconButton
        label="Switch theme"
        :icon="settings.dark ? IconSun : IconMoon"
        @click="settings.dark = !settings.dark"
      />
    </div>
    <FileActions />
  </header>
</template>
