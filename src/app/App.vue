<script setup lang="ts">
import { ref } from 'vue'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppWorkspace from '@/components/layout/AppWorkspace.vue'
import SettingsDialog from '@/features/settings/components/SettingsDialog.vue'
import { provideSession } from '@/composables/useWorkspaceSession'
import { useTheme } from '@/features/settings/composables/useTheme'

useTheme()
provideSession()
const settings = ref(false)
</script>
<template>
  <main class="flex h-dvh flex-col overflow-hidden bg-workspace text-color">
    <AppHeader @settings="settings = true" />
    <AppWorkspace @settings="settings = true" />
    <SettingsDialog v-model="settings" />
    <ConfirmDialog class="w-[min(92vw,26rem)]" />
    <Toast position="bottom-center" />
  </main>
</template>
