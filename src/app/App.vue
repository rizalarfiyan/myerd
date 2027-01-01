<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import Toast from 'primevue/toast'
import ConfirmDialog from 'primevue/confirmdialog'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppWorkspace from '@/components/layout/AppWorkspace.vue'
import SettingsDialog from '@/features/settings/components/SettingsDialog.vue'
import { provideSession } from '@/composables/useWorkspaceSession'
import { useTheme } from '@/features/settings/composables/useTheme'

useTheme()
provideSession()
const layoutTab = ref(false)
const settings = ref(false)
const devtools = import.meta.env.DEV
  ? defineAsyncComponent(() => import('./HotkeyDevtools.vue'))
  : undefined
</script>
<template>
  <main class="flex h-dvh flex-col overflow-hidden bg-workspace text-color">
    <AppHeader
      @settings="
        layoutTab = false;
        settings = true
      "
    />
    <AppWorkspace
      @settings="
        layoutTab = true;
        settings = true
      "
    />
    <SettingsDialog :layout-tab="layoutTab" v-model="settings" />
    <ConfirmDialog class="w-[min(92vw,26rem)]" />
    <component v-if="devtools" :is="devtools" />
    <Toast position="bottom-center" />
  </main>
</template>
